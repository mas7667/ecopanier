"""
Entraînement T5-small pour la génération de recettes — EcoPanier
================================================================
Dataset : Food.com Recipes (Kaggle)
  kaggle datasets download shuyangli94/food-com-recipes-and-user-interactions
  unzip food-com-recipes-and-user-interactions.zip

Exécution recommandée sur Google Colab (GPU gratuit) :
  !pip install transformers datasets torch pandas accelerate sentencepiece

Après l'entraînement le modèle est poussé sur Hugging Face Hub.
Créer un token HF sur https://huggingface.co/settings/tokens (rôle Write)
et faire : huggingface-cli login
"""

from __future__ import annotations
import ast
import random
import re
import sys

import pandas as pd
import torch
from transformers import (
    DataCollatorForSeq2Seq,
    Seq2SeqTrainer,
    Seq2SeqTrainingArguments,
    T5ForConditionalGeneration,
    T5Tokenizer,
)
from torch.utils.data import Dataset

# ── Configuration ──────────────────────────────────────────────────────────────
MODEL_NAME     = "t5-small"       # ou "t5-base" pour meilleure qualité (2× plus lent)
OUTPUT_DIR     = "./recipe-model-output"
HF_REPO        = "your-username/ecopanier-recipe-generator"  # ← modifier ici
DATASET_PATH   = "RAW_recipes.csv"
SAMPLE_SIZE    = 60_000           # lignes à utiliser (None = dataset complet ~500K)
MAX_INPUT_LEN  = 128
MAX_TARGET_LEN = 512
BATCH_SIZE     = 8                # réduire à 4 si OOM sur GPU gratuit
EPOCHS         = 3
SEED           = 42

random.seed(SEED)


# ── Helpers ────────────────────────────────────────────────────────────────────
def parse_list(raw: str) -> list[str]:
    try:
        return ast.literal_eval(raw)
    except Exception:
        return [s.strip() for s in raw.split(",") if s.strip()]


def difficulty(minutes: int) -> str:
    if minutes <= 20:
        return "Facile"
    if minutes <= 50:
        return "Moyen"
    return "Difficile"


def make_input(ingredients: list[str]) -> str:
    """Mélange les ingrédients pour apprendre des ordres variés."""
    shuffled = ingredients[:15][:]
    random.shuffle(shuffled)
    return "recipe: " + ", ".join(shuffled)


def make_target(
    name: str,
    description: str,
    minutes: int,
    ingredients: list[str],
    steps: list[str],
) -> str:
    ing_str  = " ; ".join(ingredients[:15])
    step_str = " | ".join(
        f"{i + 1}. {s.strip()}"
        for i, s in enumerate(steps[:10])
        if s.strip()
    )
    desc = re.sub(r"\s+", " ", (description or ""))[:200].replace("|", "")
    return (
        f"title: {name} | "
        f"description: {desc} | "
        f"prep_time: {min(int(minutes), 300)} | "
        f"difficulty: {difficulty(int(minutes))} | "
        f"ingredients: {ing_str} | "
        f"steps: {step_str}"
    )


# ── Dataset PyTorch ─────────────────────────────────────────────────────────────
class RecipeDataset(Dataset):
    def __init__(self, df: pd.DataFrame, tokenizer: T5Tokenizer) -> None:
        self.tokenizer = tokenizer
        self.pairs: list[tuple[str, str]] = []

        for _, row in df.iterrows():
            try:
                ingredients = parse_list(str(row["ingredients"]))
                steps       = parse_list(str(row["steps"]))
                minutes     = max(1, int(float(str(row.get("minutes", 30)))))
                if not ingredients or not steps or minutes > 300:
                    continue
                inp = make_input(ingredients)
                tgt = make_target(
                    str(row["name"]),
                    str(row.get("description", "")),
                    minutes,
                    ingredients,
                    steps,
                )
                self.pairs.append((inp, tgt))
            except Exception:
                continue

    def __len__(self) -> int:
        return len(self.pairs)

    def __getitem__(self, idx: int) -> dict:
        inp, tgt = self.pairs[idx]
        encoded = self.tokenizer(
            inp,
            max_length=MAX_INPUT_LEN,
            truncation=True,
            padding=False,
        )
        labels = self.tokenizer(
            tgt,
            max_length=MAX_TARGET_LEN,
            truncation=True,
            padding=False,
        )
        encoded["labels"] = labels["input_ids"]
        return encoded


# ── Main ────────────────────────────────────────────────────────────────────────
def main() -> None:
    print(f"PyTorch {torch.__version__} — GPU: {torch.cuda.is_available()}")

    print(f"Chargement de {DATASET_PATH} ({SAMPLE_SIZE or 'tout'} lignes)…")
    df = pd.read_csv(DATASET_PATH, nrows=SAMPLE_SIZE)
    df = df.dropna(subset=["ingredients", "steps", "name"]).sample(frac=1, random_state=SEED)

    split      = int(len(df) * 0.92)
    train_df   = df.iloc[:split].reset_index(drop=True)
    eval_df    = df.iloc[split:].reset_index(drop=True)
    print(f"  Train: {len(train_df)}  |  Eval: {len(eval_df)}")

    print(f"Chargement du modèle {MODEL_NAME}…")
    tokenizer = T5Tokenizer.from_pretrained(MODEL_NAME)
    model     = T5ForConditionalGeneration.from_pretrained(MODEL_NAME)

    train_dataset = RecipeDataset(train_df, tokenizer)
    eval_dataset  = RecipeDataset(eval_df,  tokenizer)
    print(f"  Paires train: {len(train_dataset)}  |  eval: {len(eval_dataset)}")

    collator = DataCollatorForSeq2Seq(tokenizer, model=model, padding=True)

    training_args = Seq2SeqTrainingArguments(
        output_dir=OUTPUT_DIR,
        num_train_epochs=EPOCHS,
        per_device_train_batch_size=BATCH_SIZE,
        per_device_eval_batch_size=BATCH_SIZE,
        predict_with_generate=True,
        evaluation_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="eval_loss",
        logging_steps=200,
        warmup_steps=500,
        weight_decay=0.01,
        fp16=torch.cuda.is_available(),
        push_to_hub=True,
        hub_model_id=HF_REPO,
        report_to="none",
        seed=SEED,
    )

    trainer = Seq2SeqTrainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=eval_dataset,
        tokenizer=tokenizer,
        data_collator=collator,
    )

    print("Entraînement en cours…")
    trainer.train()

    print(f"Push du modèle vers https://huggingface.co/{HF_REPO}…")
    trainer.push_to_hub(commit_message="fin entraînement EcoPanier")
    print("Modèle disponible sur Hugging Face ✓")


if __name__ == "__main__":
    if "--dry-run" in sys.argv:
        print("Dry-run OK — variables et imports corrects.")
    else:
        main()
