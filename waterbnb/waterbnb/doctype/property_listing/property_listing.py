
# Copyright (c) 2026, Prnv and contributors
# For license information, please see license.txt

import json
import re
import frappe
from frappe.website.website_generator import WebsiteGenerator


class PropertyListing(WebsiteGenerator):

    def validate(self):
        """
        Validate the listing and synchronize its publishing data.
        """

        self.generate_route()
        self.sync_cover_image()

    def generate_route(self):
        """
        Automatically generate a unique public route when a property
        becomes fully published.

        Existing routes are preserved to avoid breaking shared URLs.
        """

        # Only generate routes for fully published properties.
        is_published = (
            self.status == "Published"
            and self.is_published
            and self.approve == "Approved"
        )

        if not is_published:
            return

        # Never overwrite an existing route.
        if self.route:
            return

        if not self.listing_title:
            return

        # Convert title into a URL-friendly slug.
        slug = self.listing_title.lower().strip()

        slug = re.sub(r"[^a-z0-9]+", "-", slug)
        slug = slug.strip("-")

        if not slug:
            return

        base_route = f"properties/{slug}"
        candidate_route = base_route
        counter = 2

        # Check for duplicate routes.
        while frappe.db.exists(
            "Property Listing",
            {
                "route": candidate_route,
                "name": ["!=", self.name]
            }
        ):
            candidate_route = f"{base_route}-{counter}"
            counter += 1

        self.route = candidate_route

    def sync_cover_image(self):
        """
        Read uploaded_photo_json and set the first uploaded image
        as the Property Listing cover_image.
        """

        if not self.uploaded_photo_json:
            return

        try:
            photos = json.loads(self.uploaded_photo_json)

            if not isinstance(photos, list) or not photos:
                return

            first_photo = photos[0]
            image_url = first_photo.get("image")

            if not image_url:
                return

            self.cover_image = image_url

        except (json.JSONDecodeError, TypeError, AttributeError):
            frappe.log_error(
                frappe.get_traceback(),
                "WaterBNB: Failed to process uploaded photos"
            )
    def promote_owner_to_host(self):
        if not self.owner:
            return

        user = frappe.get_doc("User", self.owner)

        # Set host flag
        if not user.is_host:
            user.is_host = 1

        # Assign Host role only if missing
        roles = [row.role for row in user.roles]
        if "Host" not in roles:
            user.add_roles("Host")

        user.save(ignore_permissions=True)

    def on_update(self):
        """
        Attach uploaded File records to this Property Listing.
        No child table is required.
        """
        self.promote_owner_to_host()

        if not self.uploaded_photo_json:
            return

        try:
            photos = json.loads(self.uploaded_photo_json)

            if not isinstance(photos, list):
                return

            for photo in photos:
                image_url = photo.get("image")

                if not image_url:
                    continue

                file_name = frappe.db.get_value(
                    "File",
                    {"file_url": image_url},
                    "name"
                )

                if not file_name:
                    continue

                file_doc = frappe.get_doc("File", file_name)

                # Associate uploaded file with this listing
                file_doc.attached_to_doctype = self.doctype
                file_doc.attached_to_name = self.name

                # Mark uploaded images as public
                file_doc.is_private = 0

                # Associate the first image with the cover image field
                file_doc.attached_to_field = (
                    "cover_image"
                    if image_url == self.cover_image
                    else None
                    )

                file_doc.save(ignore_permissions=True)

        except (json.JSONDecodeError, TypeError, AttributeError):
            frappe.log_error(
                frappe.get_traceback(),
                "WaterBNB: Failed to attach uploaded photos"
            )
