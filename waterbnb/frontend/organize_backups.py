from pathlib import Path
import shutil
import re
import sys

ROOT = Path("src")
BACKUP_ROOT = ROOT / "backups"

MARKERS = (
    ".backup",
    ".bak",
    ".before_",
    ".pre_",
    ".stage",
)

APPLY = "--apply" in sys.argv

def get_original(filename):
    match = re.match(
        r"^(.+?\.(?:jsx|js|tsx|ts|css|json))(?:\.|$)",
        filename,
        re.IGNORECASE
    )
    return match.group(1) if match else None


def main():
    if not ROOT.exists():
        print("ERROR: src directory not found.")
        return

    files = [
        f for f in ROOT.iterdir()
        if f.is_file()
        and any(marker in f.name.lower() for marker in MARKERS)
    ]

    print(f"\nFound {len(files)} backup files.\n")

    moved = 0
    skipped = 0

    for file in files:
        original = get_original(file.name)

        if not original:
            print(f"SKIP: {file.name} (unknown original)")
            skipped += 1
            continue

        folder = BACKUP_ROOT / (
            original.replace(".", "_") + "_backups"
        )

        destination = folder / file.name

        if destination.exists():
            print(f"SKIP: {file.name} (already exists)")
            skipped += 1
            continue

        print(f"{'MOVE' if APPLY else 'PREVIEW'}: "
              f"{file.name} -> {folder}/")

        if APPLY:
            folder.mkdir(parents=True, exist_ok=True)
            shutil.move(str(file), str(destination))

        moved += 1

    print("\n========== SUMMARY ==========")
    print("Files to move:" if not APPLY else "Files moved:", moved)
    print("Files skipped:", skipped)

    if not APPLY:
        print("\nThis was a preview. Nothing was moved.")
        print("Run: python3 organize_backups.py --apply")


if __name__ == "__main__":
    main()
