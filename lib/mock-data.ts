// Mock data for the dashboard UI. Single source of truth until the database
// is wired up. Shapes follow the data model in context/project-overview.md
// (camelCase DB-style fields). Display only — no behavior here.

export type CardStatus = "new" | "learning" | "mastered";

export interface MockUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string;
}

export interface MockDeck {
  id: string;
  name: string;
  sourceLanguage: string;
  targetLanguage: string;
  description: string;
  newCount: number;
  learningCount: number;
  masteredCount: number;
}

export interface MockCard {
  id: string;
  deckId: string;
  word: string;
  translation: string;
  synonym1: string;
  synonym2: string;
  example1: string;
  example1Translation: string;
  example2: string;
  example2Translation: string;
  example3: string;
  example3Translation: string;
  status: CardStatus;
}

export interface MockDashboardStats {
  currentStreak: number;
  cardsDueToday: number;
}

export const mockUser: MockUser = {
  id: "user-1",
  firstName: "Alex",
  lastName: "Rivera",
  email: "alex.rivera@example.com",
  avatarUrl: "https://github.com/shadcn.png",
};

export const mockDecks: MockDeck[] = [
  {
    id: "deck-1",
    name: "Spanish A1",
    sourceLanguage: "English",
    targetLanguage: "Spanish",
    description: "Everyday beginner vocabulary for travel and conversation.",
    newCount: 12,
    learningCount: 8,
    masteredCount: 24,
  },
  {
    id: "deck-2",
    name: "French Essentials",
    sourceLanguage: "English",
    targetLanguage: "French",
    description: "Core words and phrases for daily life.",
    newCount: 20,
    learningCount: 5,
    masteredCount: 10,
  },
  {
    id: "deck-3",
    name: "JLPT N5 Verbs",
    sourceLanguage: "English",
    targetLanguage: "Japanese",
    description: "Common verbs for the JLPT N5 exam.",
    newCount: 6,
    learningCount: 14,
    masteredCount: 30,
  },
];

export const mockCards: MockCard[] = [
  {
    id: "card-1",
    deckId: "deck-1",
    word: "casa",
    translation: "house",
    synonym1: "hogar",
    synonym2: "vivienda",
    example1: "Mi casa es pequeña.",
    example1Translation: "My house is small.",
    example2: "Vamos a casa.",
    example2Translation: "Let's go home.",
    example3: "La casa tiene un jardín.",
    example3Translation: "The house has a garden.",
    status: "mastered",
  },
  {
    id: "card-2",
    deckId: "deck-1",
    word: "comer",
    translation: "to eat",
    synonym1: "alimentarse",
    synonym2: "tomar",
    example1: "Quiero comer algo.",
    example1Translation: "I want to eat something.",
    example2: "Comemos a las dos.",
    example2Translation: "We eat at two.",
    example3: "¿Vas a comer ahora?",
    example3Translation: "Are you going to eat now?",
    status: "learning",
  },
  {
    id: "card-3",
    deckId: "deck-1",
    word: "rápido",
    translation: "fast",
    synonym1: "veloz",
    synonym2: "ligero",
    example1: "El coche es muy rápido.",
    example1Translation: "The car is very fast.",
    example2: "Corre rápido.",
    example2Translation: "He runs fast.",
    example3: "Necesito una respuesta rápida.",
    example3Translation: "I need a fast answer.",
    status: "new",
  },
  {
    id: "card-4",
    deckId: "deck-2",
    word: "bonjour",
    translation: "hello",
    synonym1: "salut",
    synonym2: "coucou",
    example1: "Bonjour, comment ça va?",
    example1Translation: "Hello, how are you?",
    example2: "Bonjour à tous.",
    example2Translation: "Hello everyone.",
    example3: "Elle dit bonjour.",
    example3Translation: "She says hello.",
    status: "mastered",
  },
  {
    id: "card-5",
    deckId: "deck-2",
    word: "manger",
    translation: "to eat",
    synonym1: "déguster",
    synonym2: "consommer",
    example1: "J'aime manger des fruits.",
    example1Translation: "I like to eat fruit.",
    example2: "Nous allons manger.",
    example2Translation: "We are going to eat.",
    example3: "Il mange une pomme.",
    example3Translation: "He eats an apple.",
    status: "learning",
  },
  {
    id: "card-6",
    deckId: "deck-3",
    word: "食べる",
    translation: "to eat",
    synonym1: "いただく",
    synonym2: "食う",
    example1: "りんごを食べる。",
    example1Translation: "I eat an apple.",
    example2: "朝ご飯を食べる。",
    example2Translation: "I eat breakfast.",
    example3: "何を食べますか。",
    example3Translation: "What will you eat?",
    status: "new",
  },
  {
    id: "card-7",
    deckId: "deck-3",
    word: "行く",
    translation: "to go",
    synonym1: "向かう",
    synonym2: "出かける",
    example1: "学校に行く。",
    example1Translation: "I go to school.",
    example2: "明日行きます。",
    example2Translation: "I will go tomorrow.",
    example3: "どこへ行きますか。",
    example3Translation: "Where are you going?",
    status: "mastered",
  },
];

export const mockDashboardStats: MockDashboardStats = {
  currentStreak: 7,
  cardsDueToday: 18,
};
