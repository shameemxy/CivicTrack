import time
import unittest

from api._lib.priority import classify


class PriorityTests(unittest.TestCase):
    def check(self, expected, *descriptions, **context):
        for text in descriptions:
            with self.subTest(text=text):
                result = classify(text, **context)
                self.assertEqual(result.priority, expected, f"score {result.score}: {result.reason}")

    def test_critical(self):
        self.check(
            "Critical",
            "A live wire is hanging over the footpath",
            "There is a gas leak in our building, strong smell",
            "Fire has broken out behind the market",
            "The compound wall collapsed on a parked car",
            "A man is trapped under the debris",
            "A boy got an electric shock from the pole",
            "A child is drowning in the flooded underpass",
            "The transformer is sparking badly",
            "A child was injured after falling near the bus stop",
            "Open manhole right outside the school gate",
            "Strong smell of LPG in the whole apartment",
            "Transformer blast near the bus stand",
            "Electric wire fell on the road and is touching a puddle",
            "The iron pole is giving shock when it rains",
            "Old woman stuck in the lift for an hour",
            "The compound wall may fall any time",
        )

    def test_unrecognised_text_is_not_buried(self):
        self.check("Medium", "Something strange is happening behind the depot, please come")
        self.assertIn("check manually", classify("Something strange is happening behind the depot").reason)

    def test_high(self):
        self.check(
            "High",
            "Sewage is overflowing onto the main road",
            "There is no water supply in our lane",
            "Drinking water is contaminated and smells",
            "Heavy waterlogging after rain",
            "Open manhole on the second cross",
            "The traffic signal is not working at the junction",
            "Pothole for 3 weeks affecting the whole street",
        )

    def test_medium(self):
        self.check(
            "Medium",
            "There is a large pothole near the bus stop",
            "Garbage has not been collected this week",
            "The streetlight outside my house is off",
            "The drainage near the temple is blocked",
        )

    def test_low(self):
        self.check(
            "Low",
            "The paint on the park bench is faded",
            "Suggestion: please trim the grass in the layout",
            "I want to know the office timings please",
            "Minor pothole near the gate, only cosmetic",
        )

    def test_negation(self):
        self.check("Low", "There is no fire and nobody was injured", "No sign of any gas leak or fire here")
        self.assertEqual(classify("Pothole on the road, nobody injured").priority, "Medium")
        self.assertEqual(classify("No fire or smoke, just a pothole").priority, "Medium")

    def test_negation_does_not_hide_a_real_hazard(self):
        self.check(
            "Critical",
            "Nobody noticed the live wire on the road",
            "No action taken, the wire is hanging",
            "There is no light and a fire started",
            "No injuries so far, but a gas leak continues",
        )
        self.check("High", "No electricity since morning")

    def test_false_friends(self):
        for text in (
            "My neighbour was fired from his job and dumps garbage",
            "Fireworks leftovers and garbage on the road",
            "Garbage lying next to the fire station",
            "Crackers waste and trash after the festival",
            "Rainwater is trapped near the gate by garbage",
        ):
            with self.subTest(text=text):
                self.assertLess(classify(text).score, 80)
                self.assertNotIn("fire,", classify(text).reason)

    def test_softener_never_lowers_danger_to_life(self):
        self.check("Critical", "A small fire near the transformer", "Minor gas leak from the pipeline")

    def test_context_from_location(self):
        plain = classify("There is a pothole here")
        near_school = classify("There is a pothole here", location="Opposite Government School")
        self.assertEqual(near_school.score, plain.score + 15)
        # A place name alone must not create a hazard.
        self.assertEqual(classify("Please paint the sign board", location="Fire Station Road").priority, "Low")

    def test_reason_names_what_matched(self):
        reason = classify("Live wire near a school for 3 days").reason
        for fragment in ("power line", "school", "long time"):
            self.assertIn(fragment, reason)

    def test_deterministic(self):
        text = "Sewage overflow near the hospital for two weeks"
        self.assertEqual({classify(text) for _ in range(20)}, {classify(text)})

    def test_empty(self):
        for text in ("", "   \n ", None):
            self.assertEqual(classify(text), ("Low", 0, "No description provided."))

    def test_hostile_input_is_fast(self):
        samples = (
            "a" * 200_000,
            "no " * 60_000 + "fire",
            "fire " * 40_000,
            "person is " * 20_000,
            "for the last over more than " * 8_000,
            "no fire or " * 20_000,
            "wire " * 40_000,
        )
        started = time.perf_counter()
        for text in samples:
            classify(text, location=text)
        self.assertLess(time.perf_counter() - started, 5)


if __name__ == "__main__":
    unittest.main()
