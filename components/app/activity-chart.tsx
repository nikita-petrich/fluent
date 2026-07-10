"use client";

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DailyReview } from "@/lib/dashboard";

const chartConfig = {
  reviews: {
    label: "Reviews",
    // Project tokens are HSL triplets, so wrap in hsl().
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

export function ActivityChart({ data }: { data: DailyReview[] }) {
  // Pre-format the x-axis label (e.g. "Jun 15") from the per-day series. The
  // date key is a plain yyyy-mm-dd in the app timezone; parse it as UTC so the
  // label lands on the same calendar day the bucket represents.
  const chartData = data.map((day) => ({
    reviews: day.reviews,
    label: new Date(`${day.date}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reviews</CardTitle>
        <CardDescription>Cards reviewed over the last 14 days</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <AreaChart data={chartData} margin={{ left: 12, right: 12 }}>
            <defs>
              <linearGradient id="fillReviews" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-reviews)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-reviews)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Area
              dataKey="reviews"
              type="natural"
              fill="url(#fillReviews)"
              stroke="var(--color-reviews)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
