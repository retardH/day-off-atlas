import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useToday } from "@/hooks/use-today";
import { MAX_HOLIDAY_YEAR } from "@/lib/calendar";
import { countryHolidaysQuery } from "@/lib/holiday-queries";
import type { HolidayType } from "@/lib/holiday-types";
import { filterByTypes, findNextHoliday, flagEmoji } from "@/lib/holiday-utils";
import { HolidayList } from "./holiday-list";
import { NextHolidayCard } from "./next-holiday-card";
import { RegionSelect } from "./region-select";
import { TypeFilter } from "./type-filter";
import { YearSwitcher } from "./year-switcher";

export interface CountrySelection {
  country: string;
  year: number;
  region?: string;
}

interface Props {
  /** Undefined closes the dialog. */
  selection?: CountrySelection;
  /** Name lookup; undefined result means the country has no holiday data. */
  getCountryName: (code: string) => string | undefined;
  onClose: () => void;
  onChange: (patch: { year?: number; region?: string }) => void;
}

export function CountryHolidaysDialog({
  selection,
  getCountryName,
  onClose,
  onChange,
}: Props) {
  // Keep the last selection so content stays visible during the close animation.
  const [shown, setShown] = useState(selection);
  if (selection && selection !== shown) setShown(selection);

  return (
    <Dialog open={!!selection} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[min(90dvh,48rem)] flex-col gap-3 p-0 sm:max-w-lg">
        {shown && (
          <DialogBody
            key={shown.country}
            selection={shown}
            name={getCountryName(shown.country)}
            onChange={onChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DialogBody({
  selection: { country, year, region },
  name,
  onChange,
}: {
  selection: CountrySelection;
  name?: string;
  onChange: Props["onChange"];
}) {
  const today = useToday();
  const [types, setTypes] = useState<HolidayType[]>(["public"]);
  const supported = name !== undefined;

  const { data, isPending, isError, isPlaceholderData, refetch } = useQuery({
    ...countryHolidaysQuery(country, year, region),
    enabled: supported,
    placeholderData: keepPreviousData,
  });

  const counts: Partial<Record<HolidayType, number>> = {};
  for (const h of data ?? []) counts[h.type] = (counts[h.type] ?? 0) + 1;

  // If none of the selected types exist (e.g. a country with only bank
  // holidays), fall back to showing everything rather than an empty list.
  const activeTypes = types.filter((t) => counts[t]);
  const visible = data ? filterByTypes(data, activeTypes) : [];
  const currentYear = today ? Number(today.slice(0, 4)) : undefined;
  const nextInView = today ? findNextHoliday(visible, today) : undefined;

  // Late in the year the current list may have nothing left; look ahead a year.
  const needsLookahead =
    supported &&
    !!data &&
    !nextInView &&
    year === currentYear &&
    year < MAX_HOLIDAY_YEAR;
  const { data: nextYearData } = useQuery({
    ...countryHolidaysQuery(country, year + 1, region),
    enabled: needsLookahead,
  });
  const next =
    nextInView ??
    (needsLookahead && nextYearData && today
      ? findNextHoliday(filterByTypes(nextYearData, activeTypes), today)
      : undefined);

  return (
    <>
      <DialogHeader className="px-4 pt-4 pr-12">
        <DialogTitle className="flex items-center gap-2 text-xl leading-tight">
          <span aria-hidden="true" className="text-xl leading-none">
            {flagEmoji(country)}
          </span>
          {name ?? country}
        </DialogTitle>
        <DialogDescription>
          {supported
            ? `Holidays in ${year}${region ? " including regional days" : ""}.`
            : "Holiday data is not available for this country yet."}
        </DialogDescription>
      </DialogHeader>

      {supported && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4">
            <YearSwitcher year={year} onChange={(y) => onChange({ year: y })} />
            <RegionSelect
              country={country}
              region={region}
              onChange={(r) => onChange({ region: r })}
            />
          </div>

          <div className="px-4">
            <TypeFilter value={types} counts={counts} onChange={setTypes} />
          </div>

          {today &&
            next &&
            currentYear !== undefined &&
            year >= currentYear && (
              <div className="px-4">
                <NextHolidayCard holiday={next} today={today} />
              </div>
            )}

          {/* Flex column so the viewport gets a real height; its built-in
					    `height: 100%` can't resolve inside a max-height dialog. */}
          <ScrollArea className="flex min-h-0 flex-1 flex-col border-t *:data-[slot=scroll-area-viewport]:min-h-0 *:data-[slot=scroll-area-viewport]:flex-1">
            <div
              className="px-4 py-3 transition-opacity data-[stale=true]:opacity-50"
              data-stale={isPlaceholderData}
            >
              {isPending ? (
                <ListSkeleton />
              ) : isError ? (
                <div className="flex flex-col items-start gap-2 py-6 text-sm text-muted-foreground">
                  <p>Couldn't load holidays.</p>
                  <Button variant="outline" onClick={() => refetch()}>
                    Try again
                  </Button>
                </div>
              ) : visible.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">
                  No holidays match these filters.
                </p>
              ) : (
                <HolidayList holidays={visible} today={today} />
              )}
            </div>
          </ScrollArea>
        </>
      )}

      {!supported && <div className="pb-4" />}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 6 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder rows
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}
