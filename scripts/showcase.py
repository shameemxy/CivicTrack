"""The sample complaints used by the demo accounts and by the public page.

python scripts/showcase.py    writes src/data/showcase.json for the public page

The priority and its reason always come from the real classifier, never from this file.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from api._lib.priority import classify  # noqa: E402

PHOTOS = ROOT / "public" / "images" / "civic"
PRIYA, NIKHIL = "citizen@civictrack.local", "citizen2@civictrack.local"
ROADS, POWER, WATER, WASTE, SAFETY = (
    "Roads & Infrastructure", "Electricity & Streetlights", "Water Supply & Drainage",
    "Sanitation & Waste", "Public Safety & General",
)

# citizen, department, photo, location, description, status, filed days ago, last update days ago
COMPLAINTS = [
    (PRIYA, POWER, "fallen-wire", "Kankanady Market Road, near the bus shelter",
     "A live wire has fallen on the footpath and it is sparking. People are walking around it.", "In Progress", 0.3, 0.2),
    (NIKHIL, WATER, "flooded-street", "Kodialbail, road behind the government school",
     "The whole street is flooded after last night's rain and autos are stalling in the water. Children wade through it to reach school.", "Assigned", 0.8, 0.5),
    (PRIYA, WATER, "waterlogged-lane", "Bejai Church Road, 2nd Cross",
     "Sewage is overflowing from the manhole and flowing into the houses on this lane.", "Submitted", 1.1, 1.1),
    (NIKHIL, SAFETY, "broken-swing", "Kadri Park, children's play area",
     "One swing is broken and hangs by a single chain. A child was hurt on it yesterday evening.", "Assigned", 1.6, 1.0),
    (PRIYA, WASTE, "garbage-wall", "Urwa Store, behind the vegetable market",
     "Garbage has not been collected for five days and it smells very bad.", "Submitted", 2.2, 2.2),
    (NIKHIL, POWER, "leaning-pole", "Airport Road, below Maryhill",
     "An electric pole is leaning over the road since the storm. The wires are hanging low above the traffic.", "In Progress", 2.9, 2.1),
    (PRIYA, ROADS, "potholes-junction", "Pumpwell Circle, service road",
     "There is a large pothole in the middle of the road. Two-wheelers swerve to avoid it.", "In Progress", 3.4, 1.4),
    (NIKHIL, WASTE, "open-drain", "State Bank, fish market lane",
     "Plastic waste is dumped in the open drain and the stagnant water is full of mosquitoes.", "Submitted", 3.9, 3.9),
    (NIKHIL, WATER, "water-main-break", "Bendoorwell, main road",
     "A burst water pipe has broken through the road and a truck is stuck in the hole. Water has been running since morning.", "Resolved", 7.4, 5.2),
    (PRIYA, ROADS, "broken-road-edge", "Lalbagh, road beside the bus depot",
     "The damaged road edge has crumbled for about ten metres and scooters slip on the loose stones.", "Assigned", 5.3, 4.1),
    (PRIYA, SAFETY, "faded-bench", "Kadri Park, east gate",
     "The paint on the park bench is peeling and the bench needs a fresh coat.", "Resolved", 13.2, 6.3),
    (NIKHIL, SAFETY, "fallen-tree", "Balmatta Road, near the parking entrance",
     "A fallen tree is blocking half the road after the storm and buses cannot pass.", "Resolved", 9.6, 9.1),
    (PRIYA, POWER, "broken-streetlight", "Falnir Road, opposite the pharmacy",
     "The streetlight has not been working for a week and the road is dark at night.", "Resolved", 15.1, 11.4),
    (NIKHIL, WASTE, "overflowing-bins", "Hampankatta, food street",
     "The bins overflow every weekend and dogs drag the garbage across the road.", "Resolved", 17.8, 15.9),
    (PRIYA, ROADS, "pothole-close", "Attavar, near the hospital gate",
     "The potholes filled last year have opened up again and patients in autos feel every one of them.", "Resolved", 21.5, 14.7),
]


def main():
    feed = []
    for _, department, photo, location, description, status, filed, updated in COMPLAINTS:
        result = classify(description, location=location)
        if not (PHOTOS / f"{photo}.jpg").exists():
            sys.exit(f"Missing photo: {photo}.jpg")
        feed.append({
            "department": department, "photo": photo, "location": location, "description": description,
            "status": status, "filedDaysAgo": filed, "updatedDaysAgo": updated,
            "priority": result.priority, "reason": result.reason,
        })
        print(f"{result.priority:8} {status:11} {department:28} {result.reason}")
    target = ROOT / "src" / "data" / "showcase.json"
    target.write_text(json.dumps(feed, indent=1, ensure_ascii=False) + "\n", "utf-8", newline="\n")
    print(f"{len(feed)} complaints written to {target.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
