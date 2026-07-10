import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarClock, Flame, GraduationCap, Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
  getDailyReviews,
  getDeckProgress,
  getDueTodayCount,
  getRecentActivity,
  getStreak,
  type RecentActivity,
} from "@/lib/dashboard";
import { formatRelativeTime } from "@/lib/format";
import type { StudyMode } from "@/types/study";

export const metadata: Metadata = {
  title: "Dashboard",
};

const MODE_LABELS: Record<StudyMode, string> = {
  flashcard: "Flashcard",
  type: "Type",
  multiple_choice: "Multiple choice",
};

// All four dashboard elements are per-request (they change as the user studies),
// so each async section sits behind its own <Suspense> with a skeleton — the
// shell prerenders under `cacheComponents` while the data streams in.
export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Suspense fallback={<StatsSkeleton />}>
        <StatsSection />
      </Suspense>

      <Suspense fallback={<ChartSkeleton />}>
        <ChartSection />
      </Suspense>

      <Suspense fallback={<ActivitySkeleton />}>
        <ActivitySection />
      </Suspense>
    </div>
  );
}

async function StatsSection() {
  const [streak, dueToday, progressByDeck] = await Promise.all([
    getStreak(),
    getDueTodayCount(),
    getDeckProgress(),
  ]);

  let cardsMastered = 0;
  let totalCards = 0;
  for (const progress of progressByDeck.values()) {
    cardsMastered += progress.mastered;
    totalCards += progress.total;
  }

  const stats = [
    {
      label: "Current streak",
      value: `${streak} ${streak === 1 ? "day" : "days"}`,
      hint: "Consecutive study days",
      icon: Flame,
    },
    {
      label: "Cards due today",
      value: dueToday,
      hint: dueToday === 0 ? "No cards due" : "Across all decks",
      icon: CalendarClock,
    },
    {
      label: "Cards mastered",
      value: cardsMastered,
      hint: "Reached mastered status",
      icon: GraduationCap,
    },
    {
      label: "Total cards",
      value: totalCards,
      hint: "Across your library",
      icon: Layers,
    },
  ];

  return (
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
  );
}

async function ChartSection() {
  const dailyReviews = await getDailyReviews();
  return <ActivityChart data={dailyReviews} />;
}

async function ActivitySection() {
  const sessions = await getRecentActivity();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
        <CardDescription>Your latest study sessions</CardDescription>
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
          <EmptyActivity />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Deck</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Reviewed</TableHead>
                <TableHead className="text-right">Accuracy</TableHead>
                <TableHead className="text-right">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
                <ActivityRow key={session.id} session={session} />
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function ActivityRow({ session }: { session: RecentActivity }) {
  return (
    <TableRow>
      <TableCell className="font-medium">{session.deckName}</TableCell>
      <TableCell>
        <Badge variant="secondary">{MODE_LABELS[session.mode]}</Badge>
      </TableCell>
      <TableCell className="text-right">{session.cardsReviewed}</TableCell>
      <TableCell className="text-right">{session.accuracy}%</TableCell>
      <TableCell className="text-right text-muted-foreground">
        {formatRelativeTime(new Date(session.studiedAt), new Date())}
      </TableCell>
    </TableRow>
  );
}

function EmptyActivity() {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <p className="text-sm text-muted-foreground">
        No activity yet — start studying to see your sessions here.
      </p>
      <Button asChild size="sm">
        <Link href="/vocabulary">Go to Vocabulary</Link>
      </Button>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="size-4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-7 w-16" />
            <Skeleton className="mt-2 h-3 w-28" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-4 w-56" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-[250px] w-full" />
      </CardContent>
    </Card>
  );
}

function ActivitySkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}
