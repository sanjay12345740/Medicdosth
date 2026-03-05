import os
import requests
import pickle
import json
from collections import defaultdict
import time
from datetime import datetime


class CompleteMedicineMLModel:
    def __init__(self):
        self.medicines_database = {}
        self.symptom_medicine_map = defaultdict(list)
        self.ingredient_medicine_map = defaultdict(list)
        self.brand_generic_map = {}
        self.all_symptoms = set()
        self.training_samples = 0

    def fetch_all_medicines_from_fda(self, limit=25000):
        """Fetch ALL detailed medicine data from OpenFDA API"""
        print(f"Fetching comprehensive medicine data from OpenFDA API (up to {limit})...")

        medicines = []
        skip = 0
        batch_size = 100
        fetched = 0

        try:
            while fetched < limit:
                url = "https://api.fda.gov/drug/label.json"
                params = {
                    "limit": batch_size,
                    "skip": skip,
                }

                print(
                    f"  Fetching batch {fetched // batch_size + 1}... ({fetched}/{limit})",
                    end="\r",
                )

                response = requests.get(url, params=params, timeout=10)

                if response.status_code == 200:
                    data = response.json()

                    if "results" not in data or len(data["results"]) == 0:
                        print(f"\nReached end of API data at {fetched} medicines")
                        break

                    for drug in data["results"]:
                        if fetched >= limit:
                            break

                        medicine_info = self._parse_complete_fda_drug(drug)
                        if medicine_info:
                            medicines.append(medicine_info)
                            fetched += 1

                    skip += batch_size
                else:
                    print(f"\nAPI Error: {response.status_code}")
                    break

                time.sleep(0.1)

        except Exception as e:
            print(f"\nError: {str(e)}")

        print(f"\nFetched {len(medicines)} complete medicine records")
        return medicines

    def _parse_complete_fda_drug(self, drug_data):
        """Extract ALL available information from FDA drug data"""
        try:
            openfda = drug_data.get("openfda", {})

            brand_names = openfda.get("brand_name", [])
            generic_names = openfda.get("generic_name", [])
            active_ingredients = openfda.get("active_ingredient", [])
            manufacturer = openfda.get("manufacturer_name", [])
            substance_name = openfda.get("substance_name", [])
            rxcui = openfda.get("rxcui", [])
            ndc_codes = openfda.get("ndc", [])

            medicine_name = (
                brand_names[0]
                if brand_names
                else generic_names[0]
                if generic_names
                else active_ingredients[0]
                if active_ingredients
                else None
            )

            if not medicine_name:
                return None

            indications = self._extract_list_field(drug_data, "indications_and_usage")
            dosage_admin = self._extract_list_field(drug_data, "dosage_and_administration")
            contraindications = self._extract_list_field(drug_data, "contraindications")
            warnings = self._extract_list_field(drug_data, "warnings")
            precautions = self._extract_list_field(drug_data, "precautions")
            adverse_reactions = self._extract_list_field(drug_data, "adverse_reactions")
            drug_interactions = self._extract_list_field(drug_data, "drug_interactions")
            overdosage = self._extract_list_field(drug_data, "overdosage")
            storage_handling = self._extract_list_field(drug_data, "storage_and_handling")
            how_supplied = self._extract_list_field(drug_data, "how_supplied")
            clinical_pharmacology = self._extract_list_field(drug_data, "clinical_pharmacology")
            mechanism_of_action = self._extract_list_field(drug_data, "mechanism_of_action")
            pharmacodynamics = self._extract_list_field(drug_data, "pharmacodynamics")
            pharmacokinetics = self._extract_list_field(drug_data, "pharmacokinetics")

            route = openfda.get("route", [])
            dosage_form = openfda.get("dosage_form", [])

            symptoms = self._extract_symptoms(indications)

            medicine_info = {
                "id": medicine_name.lower().replace(" ", "_"),
                "medicine_name": medicine_name,
                "brand_names": brand_names,
                "generic_names": generic_names,
                "active_ingredients": active_ingredients,
                "substance_name": substance_name,
                "ndc_codes": ndc_codes,
                "rxcui": rxcui,
                "manufacturer": manufacturer,
                "route": route,
                "dosage_form": dosage_form,
                "indications": indications,
                "symptoms": symptoms,
                "contraindications": contraindications,
                "warnings": warnings,
                "precautions": precautions,
                "dosage_and_administration": dosage_admin,
                "how_supplied": how_supplied,
                "adverse_reactions": adverse_reactions,
                "drug_interactions": drug_interactions,
                "mechanism_of_action": mechanism_of_action,
                "clinical_pharmacology": clinical_pharmacology,
                "pharmacodynamics": pharmacodynamics,
                "pharmacokinetics": pharmacokinetics,
                "overdosage": overdosage,
                "storage_and_handling": storage_handling,
                "last_updated": datetime.now().isoformat(),
            }

            return medicine_info

        except Exception:
            return None

    def _extract_list_field(self, drug_data, field_name):
        """Extract and clean list field from FDA data"""
        data = drug_data.get(field_name, [])
        if isinstance(data, list):
            return [str(item).strip() for item in data if item]
        return [str(data).strip()] if data else []

    def _extract_symptoms(self, indications_list):
        """Extract symptoms from indications text"""
        common_conditions = [
            "pain",
            "headache",
            "migraine",
            "fever",
            "cough",
            "cold",
            "flu",
            "sore throat",
            "nausea",
            "vomiting",
            "diarrhea",
            "constipation",
            "allergy",
            "allergies",
            "itch",
            "itching",
            "rash",
            "inflammation",
            "swelling",
            "edema",
            "anxiety",
            "depression",
            "insomnia",
            "sleep",
            "infection",
            "bacterial",
            "fungal",
            "viral",
            "diabetes",
            "hypertension",
            "cholesterol",
            "arthritis",
            "gout",
            "asthma",
            "bronchitis",
            "pneumonia",
            "ulcer",
            "heartburn",
            "reflux",
            "acid",
            "cramp",
            "spasm",
            "inflammatory",
            "rheumatoid",
            "osteoporosis",
            "cancer",
            "tumor",
            "seizure",
            "epilepsy",
            "parkinson",
            "alzheimer",
            "dementia",
            "high blood pressure",
            "high cholesterol",
            "angina",
            "heart",
            "cardiac",
        ]

        symptoms = set()
        full_text = " ".join(indications_list).lower()

        for condition in common_conditions:
            if condition in full_text:
                symptoms.add(condition)

        return list(symptoms)

    def train_from_medicines(self, medicines):
        """Build complete database from medicines"""
        print(f"\nBuilding comprehensive database from {len(medicines)} medicines...")

        for idx, medicine in enumerate(medicines):
            if (idx + 1) % 1000 == 0:
                print(f"  Processing {idx + 1}/{len(medicines)}...", end="\r")

            medicine_id = medicine["id"]
            self.medicines_database[medicine_id] = medicine

            for symptom in medicine["symptoms"]:
                self.symptom_medicine_map[symptom].append(medicine_id)

            for ingredient in medicine["active_ingredients"]:
                self.ingredient_medicine_map[ingredient.lower()].append(medicine_id)

            for brand in medicine["brand_names"]:
                self.brand_generic_map[brand.lower()] = medicine_id
            for generic in medicine["generic_names"]:
                self.brand_generic_map[generic.lower()] = medicine_id

            self.all_symptoms.update(medicine["symptoms"])
            self.training_samples += 1

        print("\nDatabase created!")
        print(f"   Total medicines: {len(self.medicines_database)}")
        print(f"   Unique symptoms: {len(self.all_symptoms)}")
        print(f"   Training samples: {self.training_samples}")

    def search_medicine(self, query):
        """Search for medicine by name"""
        query_lower = query.lower()
        results = []

        for _, medicine in self.medicines_database.items():
            name_lower = medicine["medicine_name"].lower()
            if query_lower in name_lower or name_lower in query_lower:
                results.append(medicine)

        return sorted(results, key=lambda x: len(x["medicine_name"]))[:20]

    def get_medicine_by_symptom(self, symptom, limit=10):
        """Get medicines for specific symptom"""
        symptom_lower = symptom.lower()
        medicine_ids = self.symptom_medicine_map.get(symptom_lower, [])

        medicines = [self.medicines_database[mid] for mid in medicine_ids[:limit]]
        return medicines

    def recommend_by_symptoms(self, symptoms_text, top_n=10):
        """Recommend medicines based on symptoms"""
        symptom_list = [s.strip().lower() for s in symptoms_text.split(",")]
        medicine_scores = defaultdict(float)

        for symptom in symptom_list:
            if symptom in self.symptom_medicine_map:
                for medicine_id in self.symptom_medicine_map[symptom]:
                    medicine_scores[medicine_id] += 1

        sorted_ids = sorted(
            medicine_scores.items(), key=lambda x: x[1], reverse=True
        )[:top_n]

        recommendations = [self.medicines_database[mid] for mid, _ in sorted_ids]
        return recommendations

    def save_database(self, filename="medicine_database.pkl"):
        """Save complete database"""
        base_dir = os.path.dirname(__file__)
        target_path = os.path.join(base_dir, filename)
        print(f"\nSaving database to {target_path}...")

        database = {
            "medicines_database": self.medicines_database,
            "symptom_medicine_map": dict(self.symptom_medicine_map),
            "ingredient_medicine_map": dict(self.ingredient_medicine_map),
            "brand_generic_map": self.brand_generic_map,
            "all_symptoms": list(self.all_symptoms),
            "training_samples": self.training_samples,
            "saved_at": datetime.now().isoformat(),
        }

        try:
            with open(target_path, "wb") as f:
                pickle.dump(database, f)
            print(f"Database saved successfully! ({target_path})")
            return True
        except Exception as e:
            print(f"Error: {str(e)}")
            return False


def main():
    """Main training function"""
    print("=" * 70)
    print("MediAI Pro - Complete OpenFDA Database Training")
    print("=" * 70)

    model = CompleteMedicineMLModel()

    limit = int(os.getenv("OPENFDA_LIMIT", "10000"))
    medicines = model.fetch_all_medicines_from_fda(limit=limit)

    if not medicines:
        print("No medicines fetched")
        return

    model.train_from_medicines(medicines)
    model.save_database()

    print("\n" + "=" * 70)
    print("DATABASE STATISTICS")
    print("=" * 70)
    print(f"Total medicines indexed: {len(model.medicines_database)}")
    print(f"Total symptoms tracked: {len(model.all_symptoms)}")

    print("\nTop 20 Most Common Symptoms:")
    symptom_counts = defaultdict(int)
    for med in model.medicines_database.values():
        for symptom in med["symptoms"]:
            symptom_counts[symptom] += 1

    for symptom, count in sorted(
        symptom_counts.items(), key=lambda x: x[1], reverse=True
    )[:20]:
        print(f"   - {symptom.title()}: {count} medicines")

    print("\n" + "=" * 70)
    print("TESTING SEARCH FUNCTIONALITY")
    print("=" * 70)

    test_queries = ["Aspirin", "Ibuprofen", "Acetaminophen", "Amoxicillin"]

    for query in test_queries:
        results = model.search_medicine(query)
        if results:
            print(f"\nSearch: '{query}'")
            for med in results[:3]:
                print(f"   OK: {med['medicine_name']}")
                print(f"     Active: {', '.join(med['active_ingredients'][:2])}")
        else:
            print(f"\nSearch: '{query}' - No results")

    print("\n" + "=" * 70)
    print("TRAINING COMPLETE!")
    print("=" * 70)
    print("Database saved: medicine_database.pkl")
    print("Start server with: npm start")


if __name__ == "__main__":
    main()
