import type { Metadata } from "next";
import { CalendarClock, Flame, GraduationCap, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ActivityChart } from "@/components/app/activity-chart";
import {
  mockDashboardStats,
  mockDecks,
  mockStudySessions,
  type StudyMode,
} from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Dashboard",
};

const MODE_LABELS: Record<StudyMode, string> = {
  flashcard: "Flashcard",
  type: "Type",
  multiple_choice: "Multiple choice",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function deckName(deckId: string) {
  return mockDecks.find((deck) => deck.id === deckId)?.name ?? "Unknown deck";
}

export default function DashboardPage() {
  const cardsMastered = mockDecks.reduce(
    (sum, deck) => sum + deck.masteredCount,
    0,
  );

  const stats = [
    {
      label: "Current streak",
      value: `${mockDashboardStats.currentStreak} days`,
      hint: "Consecutive study days",
      icon: Flame,
    },
    {
      label: "Cards due today",
      value: mockDashboardStats.cardsDueToday,
      hint: "Across all decks",
      icon: CalendarClock,
    },
    {
      label: "Cards mastered",
      value: cardsMastered,
      hint: "Reached mastered status",
      icon: GraduationCap,
    },
    {
      label: "Active decks",
      value: mockDecks.length,
      hint: "Decks in your library",
      icon: Layers,
    },
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription>{stat.label}</CardDescription>
              <stat.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <ActivityChart />

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Your latest study sessions</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Deck</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Reviewed</TableHead>
                <TableHead className="text-right">Accuracy</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockStudySessions.map((session) => {
                const accuracy = Math.round(
                  (session.correctCount / session.cardsReviewed) * 100,
                );
                return (
                  <TableRow key={session.id}>
                    <TableCell className="font-medium">
                      {deckName(session.deckId)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {MODE_LABELS[session.mode]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {session.cardsReviewed}
                    </TableCell>
                    <TableCell className="text-right">{accuracy}%</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {dateFormatter.format(new Date(session.studiedAt))}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
