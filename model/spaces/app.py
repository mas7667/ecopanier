"""
Hugging Face Spaces — API FastAPI pour EcoPanier
=================================================
Déploiement :
  1. Créer un Space HF de type "Docker" (ou "Gradio" avec sdk: docker)
  2. Uploader ce fichier + requirements.txt dans le Space
  3. Définir la variable d'environnement MODEL_ID = your-username/ecopanier-recipe-generator
  4. L'URL publique du Space devient EXPO_PUBLIC_HF_SPACE_URL dans l'app

Endpoint principal : POST /generate
"""

from __future__ import annotations
import os
import re
import uuid
from typing import Optional

import torch
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import T5ForConditionalGeneration, T5Tokenizer

# ── Config ─────────────────────────────────────────────────────────────────────
MODEL_ID    = os.getenv("MODEL_ID", "your-username/ecopanier-recipe-generator")
MAX_NEW_TOK = 512
DEVICE      = "cuda" if torch.cuda.is_available() else "cpu"

print(f"Device: {DEVICE}")
print(f"Chargement du modèle {MODEL_ID}…")
tokenizer = T5Tokenizer.from_pretrained(MODEL_ID)
model     = T5ForConditionalGeneration.from_pretrained(MODEL_ID).to(DEVICE)
model.eval()
print("Modèle prêt ✓")

# ── FastAPI ─────────────────────────────────────────────────────────────────────
app = FastAPI(title="EcoPanier Recipe Generator API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


# ── Schémas Pydantic ────────────────────────────────────────────────────────────
class GenerateRequest(BaseModel):
    ingredients: list[str]
    language: str = "fr"
    count: int = 5


class RecipeOut(BaseModel):
    id: str
    name: str
    description: str
    prepTime: int
    servings: int
    difficulty: str
    ingredients: list[str]
    steps: list[str]
    image: Optional[str] = None


class GenerateResponse(BaseModel):
    recipes: list[RecipeOut]


# ── Parser de sortie T5 ─────────────────────────────────────────────────────────
def _field(text: str, key: str, default: str = "") -> str:
    m = re.search(
        rf"{re.escape(key)}:\s*(.*?)(?:\s*\|\s*\w+:|$)",
        text,
        re.IGNORECASE | re.DOTALL,
    )
    return m.group(1).strip() if m else default


def parse_recipe_output(text: str) -> dict:
    name        = _field(text, "title")       or "Recette IA"
    description = _field(text, "description") or ""
    prep_raw    = _field(text, "prep_time",  "30")
    difficulty  = _field(text, "difficulty", "Moyen")
    ing_raw     = _field(text, "ingredients")
    steps_raw   = _field(text, "steps")

    try:
        prep_time = min(int(re.sub(r"\D", "", prep_raw) or "30"), 300)
    except Exception:
        prep_time = 30

    if difficulty not in ("Facile", "Moyen", "Difficile"):
        difficulty = "Moyen"

    ingredients = [i.strip() for i in ing_raw.split(";") if i.strip()] if ing_raw else []

    steps: list[str] = []
    for chunk in steps_raw.split("|"):
        s = re.sub(r"^\s*\d+\.\s*", "", chunk).strip()
        if s:
            steps.append(s)

    return {
        "id": str(uuid.uuid4()),
        "name": name,
        "description": description,
        "prepTime": prep_time,
        "servings": 4,
        "difficulty": difficulty,
        "ingredients": ingredients,
        "steps": steps,
        "image": None,
    }


# ── Génération ──────────────────────────────────────────────────────────────────
def _generate_one(ingredients: list[str], temperature: float = 0.85) -> dict:
    import random
    shuffled = ingredients[:15][:]
    random.shuffle(shuffled)
    input_text = "recipe: " + ", ".join(shuffled)

    inputs = tokenizer(
        input_text,
        return_tensors="pt",
        max_length=128,
        truncation=True,
    ).to(DEVICE)

    with torch.no_grad():
        output_ids = model.generate(
            **inputs,
            max_new_tokens=MAX_NEW_TOK,
            num_beams=4,
            do_sample=True,
            temperature=temperature,
            top_k=50,
            repetition_penalty=1.3,
        )

    text = tokenizer.decode(output_ids[0], skip_special_tokens=True)
    return parse_recipe_output(text)


# ── Routes ──────────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_ID, "device": DEVICE}


@app.post("/generate", response_model=GenerateResponse)
def generate(req: GenerateRequest):
    if not req.ingredients:
        raise HTTPException(status_code=400, detail="La liste d'ingrédients est vide.")

    recipes: list[RecipeOut] = []
    # Varier la température pour diversifier les recettes générées
    temperatures = [0.7, 0.85, 0.9, 1.0, 0.75]
    for i in range(min(req.count, 10)):
        temp = temperatures[i % len(temperatures)]
        try:
            raw = _generate_one(req.ingredients, temperature=temp)
            recipes.append(RecipeOut(**raw))
        except Exception as e:
            print(f"Erreur génération #{i}: {e}")

    if not recipes:
        raise HTTPException(status_code=500, detail="Impossible de générer des recettes.")

    return GenerateResponse(recipes=recipes)
