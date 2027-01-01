import random

random.seed(42)

state_codes = [
    "AN", "AP", "AR", "AS", "BR", "CG", "CH",
    "DD", "DL", "DN", "GA", "GJ", "HP", "HR",
    "JH", "JK", "KA", "KL", "LA", "LD", "MH",
    "ML", "MN", "MP", "MZ", "NL", "OR", "PB",
    "PY", "RJ", "SK", "TG", "TN", "TR", "UP",
    "UR", "WB"
]

company_types = [
    "PLC", "PTC", "OPC", "GOI", "SGC", "NPL",
    "FLC", "FTC", "ULL", "ULT", "GAP", "GAT"
]

industry_codes = [
    "17110", "74140", "72900", "74999",
    "72200", "51909", "40101", "65190"
]

with open("bulk_test.txt", "w", encoding="utf-8") as file:
    for i in range(10000):
        state = state_codes[(i // 2) % len(state_codes)]
        industry = random.choice(industry_codes)
        company_type = random.choice(company_types)
        year = random.randint(2020, 2026)

        listing = (
            random.choice(["L", "U"])
            if company_type == "PLC"
            else "U"
        )

        # Make 50% of identifiers invalid
        if i % 2 != 0:
            state = "ZZ"

        cin = (
            f"{listing}{industry}{state}"
            f"{year}{company_type}{i + 1:06d}"
        )

        file.write(cin + "\n")

print("10,000 test identifiers generated successfully!")