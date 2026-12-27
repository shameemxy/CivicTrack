"""Automatic priority rules for grievances.

Pure standard library: no network, no keys, same input gives the same answer.
Tune behaviour by editing RULES, the weights and the thresholds below.

score = strongest issue weight
        + 5 for each further issue (at most +10)
        + one bonus each for vulnerable people, scale and duration
        - a softener penalty ("minor", "cosmetic"), never applied to danger to life
"""
import re
from typing import NamedTuple

THRESHOLDS = (("Critical", 80), ("High", 50), ("Medium", 25))  # below 25 is Low
UNMATCHED = 25       # no rule fits: Medium, so an unusual emergency is not buried in the Low queue
DANGER = 80          # an issue this heavy is a danger to life and cannot be softened
SOFTENER_PENALTY = 15
MAX_INPUT = 20000

# kind: "hazard"  issue that can be negated ("no fire", "nobody injured")
#       "issue"   civic problem; its wording may itself contain "no" or "not"
#       "vulnerable" / "scale" / "duration"  context bonus, counted once per kind
#       "softener" lowers the score
# Patterns avoid nested repetition so matching stays linear on hostile input.
RULES = [
    # kind        weight  label                              pattern
    ("hazard",     95, "electrocution or electric shock",    r"electrocut(?:ed|ion|ing)?|electric(?:al)? shocks?|(?:giving|getting|got|gives) (?:a |an )?(?:electric )?shocks?|current (?:is )?(?:leaking|leakage|passing)"),
    ("hazard",     95, "drowning",                           r"drown(?:ed|ing|s)?"),
    ("hazard",     95, "person trapped",                     r"(?:person|people|man|woman|child|children|boy|girl|worker|someone|somebody|resident)s? (?:is |are |was |were |got )?(?:trapped|buried)|(?:trapped|buried) (?:inside|under|beneath)|stuck (?:in|inside) (?:the |a )?(?:lift|elevator|well|borewell|debris)"),
    ("hazard",     90, "live, fallen or hanging power line", r"live (?:electric(?:al|ity)? |power )?(?:wires?|cables?)|(?:fallen|hanging|dangling|snapped|exposed|naked|open) (?:electric(?:al|ity)? |power )?(?:wires?|cables?)|(?:wires?|cables?|power lines?) (?:is |are |has |have )?(?:hanging|dangling|fallen|snapped|sparking|exposed)|(?:fallen|snapped) power lines?|(?:wires?|cables?) (?:is |are )?(?:lying|on (?:the )?(?:road|ground|street|footpath))|(?:wires?|cables?) (?:has |have )?(?:fell|broke|came down|touching)|(?:fell|fallen) on (?:the )?(?:power|electric(?:ity)?) (?:lines?|wires?)"),
    ("hazard",     90, "gas leak",                           r"gas (?:is |cylinder )?leak(?:s|ed|ing|age)?|leaking gas|smell of (?:lpg|cooking gas|gas)|(?:lpg|gas) (?:smell|leak(?:s|ed|ing|age)?)"),
    ("hazard",     90, "explosion or blast",                 r"explo(?:de|ded|des|ding|sions?)|blasts?|(?:transformer|cylinder|boiler) (?:has |had )?burst"),
    ("hazard",     85, "fire",                               r"(?:fires?(?! ?(?:station|department|brigade|engine|hydrant|extinguisher|cracker|safety|service))|ablaze|in flames)"),
    ("hazard",     85, "collapse or falling structure",      r"collaps(?:e|ed|es|ing)|caved in|(?:wall|roof|building|bridge|slab) (?:has |had )?(?:fell|fallen)|(?:wall|roof|building|bridge|slab) (?:is )?(?:about|going) to (?:fall|cave)|(?:wall|roof|building|bridge|slab) (?:may|might|could|can|will) (?:fall|cave)"),
    ("hazard",     80, "sparking or short circuit",          r"spark(?:s|ed|ing)|short[- ]circuit"),
    ("hazard",     70, "injury or death",                    r"injur(?:y|ies|ed)|died|deaths?|killed|bleeding|hurt|fatal"),
    ("hazard",     60, "burning or smoke",                   r"burning|smoke"),
    ("hazard",     65, "open manhole or uncovered pit",      r"(?:open|uncovered|broken|missing) (?:manholes?|drains?|pits?|borewells?)|manholes? (?:is |are )?(?:open|uncovered)|manhole covers? (?:is )?(?:missing|broken)"),
    ("hazard",     55, "accident",                           r"accidents?"),
    ("hazard",     55, "animal attack",                      r"dog bites?|bitten|snakes?|attack(?:ed|ing)? by (?:stray )?(?:dogs|cattle|monkeys)"),

    ("issue",      55, "unsafe drinking water",              r"(?:contaminated|dirty|muddy|foul|polluted|brown) (?:drinking |tap )?water|water (?:is )?(?:contaminated|polluted)"),
    ("issue",      50, "sewage overflow",                    r"sewage|sewer (?:is )?(?:overflow(?:ing|ed)?|blocked|burst)"),
    ("issue",      50, "flooding or waterlogging",           r"flood(?:s|ed|ing)?|water[- ]?logg(?:ed|ing)"),
    ("issue",      50, "water or power supply cut off",      r"no (?:drinking )?(?:water|power|electricity|current)|(?:water|power|electricity|current) (?:supply )?(?:is |has been )?(?:cut|off|stopped|not (?:coming|available))|power (?:cut|outage|failure)s?"),
    ("issue",      50, "burst pipe",                         r"(?:burst|broken) (?:water )?(?:pipe|pipeline|main)s?|(?:pipe|pipeline) (?:has )?burst"),
    ("issue",      55, "damaged electric pole",              r"(?:broken|damaged|tilted|leaning) (?:electric(?:al|ity)? |light )?poles?|(?:electric(?:al|ity)? )?poles? (?:is |are )?(?:broken|damaged|tilted|leaning)"),
    ("issue",      50, "fallen tree",                        r"(?:fallen|uprooted) trees?|trees? (?:has |have )?(?:fallen|fell)"),
    ("issue",      50, "traffic signal failure",             r"(?:traffic )?signals? (?:is |are )?(?:not working|broken|off)|broken traffic signals?"),
    ("issue",      30, "pothole or damaged road",            r"pot ?holes?|(?:damaged|broken|bad) roads?|road (?:is )?(?:damaged|broken)|speed ?breaker"),
    ("issue",      30, "drainage problem",                   r"drainage|(?:blocked|clogged|choked) (?:drain|gutter)s?|(?:drain|gutter)s? (?:is |are )?(?:blocked|clogged|choked|overflowing)|stagnant water|mosquito(?:es|s)?"),
    ("issue",      30, "garbage or waste",                   r"garbage|rubbish|trash|waste (?:is )?(?:dumped|piling|not collected)|dumping"),
    ("issue",      30, "streetlight fault",                  r"street ?(?:light|lamp)s?"),
    ("issue",      30, "water supply or leak",               r"water (?:supply|leak(?:s|ing|age)?|pressure)|leaking (?:water|pipe)s?"),
    ("issue",      25, "nuisance or obstruction",            r"bad smell|stench|foul smell|encroachment|illegal(?:ly)? park(?:ed|ing)|footpath|stray (?:dogs?|cattle)"),
    ("issue",      10, "routine upkeep or request",          r"paint(?:ing)?|sign ?boards?|bench(?:es)?|grass|park|noise|suggestion|timings?|enquiry"),

    ("vulnerable", 15, "children, elderly or patients",      r"child(?:ren)?|kids?|students?|elderly|senior citizens?|old (?:people|man|woman)|pregnant|disabled|patients?|infants?|bab(?:y|ies)"),
    ("vulnerable", 15, "near a school or hospital",          r"schools?|hospitals?|clinics?|anganwadi|colleges?"),
    ("scale",      15, "affects many people",                r"(?:whole|entire) (?:street|road|area|village|ward|colony|locality|layout|neighbou?rhood|town)|hundreds|thousands|(?:many|several|all) (?:houses|homes|families|households|residents|people)"),
    ("duration",   10, "ongoing for a long time",            r"(?:for|since) (?:the )?(?:(?:last|past|over|more than) )?(?:\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|a|several|many|few) (?:days|weeks?|months?|years?)|since (?:last )?(?:week|month|year)|for (?:weeks|months|years)"),
    ("softener",    0, "described as minor",                 r"minor|cosmetic|slight(?:ly)?|small|not urgent|no hurry"),
]

_COMPILED = [(kind, weight, label, re.compile(rf"\b(?:{pattern})\b")) for kind, weight, label, pattern in RULES]

_NEGATORS = {"no", "not", "without", "never", "nobody", "none", "nil", "nothing", "isn't", "wasn't", "aren't"}
# Words allowed between a negator and the hazard: "no sign of any fire", "nobody was hurt".
_FILLERS = {"a", "an", "the", "any", "sign", "signs", "of", "risk", "chance", "danger", "is", "was", "are", "were",
            "has", "have", "had", "been", "got", "yet", "one", "person", "people", "major", "serious", "there"}


class Result(NamedTuple):
    priority: str
    score: int
    reason: str


def _negated(text, start):
    """True when a negator sits directly before the match, within a short window."""
    before = text[max(0, start - 60):start]
    words = re.findall(r"[a-z']+|[.,;:!?]", before)
    i = len(words) - 1
    while i >= 0:
        word = words[i]
        if word in _NEGATORS:
            return True
        if word in ("or", "nor"):  # "no gas leak or fire"
            listed = words[max(0, i - 6):i]
            return any(w in ("no", "without", "neither") for w in listed) and not set(listed) & set(".,;:!?")
        if word in _FILLERS:
            i -= 1
        else:
            return False
    return False


def _normalise(value):
    text = str(value or "")[:MAX_INPUT].lower().replace("\u2019", "'")
    return " ".join(text.split())


def classify(description, category=None, location=None):
    """Return the priority, score and a short reason for a grievance."""
    text = _normalise(description)
    if not text:
        return Result("Low", 0, "No description provided.")
    # Location and category only add context; they never create a hazard on their own.
    context = f"{_normalise(location)} . {_normalise(category)}"

    issues, bonuses, softened, ruled_out = [], {}, False, False
    for kind, weight, label, regex in _COMPILED:
        if kind == "hazard":
            mentions = [_negated(text, m.start()) for m in regex.finditer(text)]
            found = not all(mentions)
            ruled_out = ruled_out or (bool(mentions) and not found)
        elif kind in ("vulnerable", "scale"):
            found = any(not _negated(text, m.start()) for m in regex.finditer(text)) or regex.search(context)
        else:
            found = regex.search(text)
        if not found:
            continue
        if kind in ("hazard", "issue"):
            issues.append((weight, label))
        elif kind == "softener":
            softened = True
        else:
            bonuses.setdefault(kind, (weight, label))

    issues.sort(key=lambda item: -item[0])
    strongest = issues[0][0] if issues else 0
    score = strongest + min(10, 5 * max(0, len(issues) - 1)) + sum(w for w, _ in bonuses.values())
    softened = softened and strongest < DANGER
    if softened:
        score -= SOFTENER_PENALTY
    score = max(0, min(100, score))

    unknown = not issues and not ruled_out
    if unknown:
        score = max(score, UNMATCHED)

    priority = next((name for name, floor in THRESHOLDS if score >= floor), "Low")
    matched = [label for _, label in issues[:3]] + [label for _, label in bonuses.values()]
    if softened:
        matched.append("described as minor")
    reason = f"Matched: {', '.join(matched)}." if matched else "No active hazard described."
    if unknown:
        reason = "No known issue recognised, please check manually."
    return Result(priority, score, reason)
