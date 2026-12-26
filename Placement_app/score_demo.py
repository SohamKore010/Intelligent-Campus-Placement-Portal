"""Run from Placement_app to refresh the demo model outputs before deployment."""
import json
import os
import random
import secrets
import subprocess
from pathlib import Path

os.environ["ML_API_SECRET"] = secrets.token_hex(32)
from api import StudentData, api_secret, predict_placement

rng = random.Random(317)
source = "console.log(JSON.stringify(require('../server/services/sampleCohort').sampleCohort(2027)))"
records = json.loads(subprocess.check_output(["node", "-e", source]))
mapping = json.loads(Path("../server/data/branchCodes.json").read_text())
outputs = {}
for row in records:
    # Inputs vary with academic record. Outcomes and offers are never features.
    def score():
        return round(min(100, max(15, rng.gauss(row["cgpa"] * 8.7, 14))), 1)

    features = dict(avg_test_score=score(), technical_score=score(), aptitude_score=score(),
                    num_projects=rng.randint(0, 6), num_internships=rng.randint(0, 3))
    student = StudentData(student_id=row["serial"], name="Demo", branch=mapping[row["branch"]],
                          skills=row["skills"], cgpa=row["cgpa"], **features)
    result = predict_placement(student, api_secret)
    outputs[row["serial"]] = {
        **features, "placement_probability": round(result["probability"], 7),
        "company": result["company"],
        "company_probabilities": {k: round(v, 6) for k, v in result["company_probabilities"].items()},
    }
# One row per line makes it easier to compare future changes.
lines = [json.dumps(k) + ":" + json.dumps(v, separators=(",", ":")) for k, v in outputs.items()]
Path("../server/data/demoAssessments.json").write_text("{\n" + ",\n".join(lines) + "\n}\n")
print(len(outputs), "assessments,", sum(v["placement_probability"] > .5 for v in outputs.values()), "above 50%")
