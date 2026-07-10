import { Badge } from "@/components/ui/badge";
import type { QueueCard } from "@/types/study";

// One example sentence + its translation. Renders nothing if the sentence is
// absent. Shared by every mode's reveal.
function ExampleRow({
  sentence,
  translation,
}: {
  sentence: string | null;
  translation: string | null;
}) {
  if (!sentence) return null;
  return (
    <li className="space-y-0.5">
      <p className="text-sm">{sentence}</p>
      {translation ? (
        <p className="text-sm text-muted-foreground">{translation}</p>
      ) : null}
    </li>
  );
}

/**
 * The revealed answer detail for a card — translation, synonyms, and example
 * sentences. Used on the flashcard back and in the type/MC reveal so every mode
 * shows the same rich answer. `showTranslation` is off for the flashcard back
 * (which renders its own heading) and on for the auto-graded modes.
 */
export function CardBack({
  card,
  showTranslation = false,
}: {
  card: QueueCard;
  showTranslation?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {showTranslation ? (
        <div>
          <p className="text-2xl font-semibold">{card.translation}</p>
          <p className="text-sm text-muted-foreground">{card.word}</p>
        </div>
      ) : null}

      {(card.synonym_1 || card.synonym_2) && (
        <div>
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Synonyms
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            {[card.synonym_1, card.synonym_2]
              .filter((s): s is string => Boolean(s))
              .map((synonym) => (
                <Badge key={synonym} variant="secondary">
                  {synonym}
                </Badge>
              ))}
          </div>
        </div>
      )}

      {(card.example_1 || card.example_2 || card.example_3) && (
        <div>
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Examples
          </p>
          <ul className="mt-1 space-y-2">
            <ExampleRow
              sentence={card.example_1}
              translation={card.example_1_translation}
            />
            <ExampleRow
              sentence={card.example_2}
              translation={card.example_2_translation}
            />
            <ExampleRow
              sentence={card.example_3}
              translation={card.example_3_translation}
            />
          </ul>
        </div>
      )}
    </div>
  );
}
