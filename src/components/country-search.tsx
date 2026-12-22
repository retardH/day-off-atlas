import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import type { Country } from "@/lib/holiday-types";
import { flagEmoji } from "@/lib/holiday-utils";

interface CountrySearchProps {
  countries: Country[];
  value?: string;
  onSelect: (code: string) => void;
  disabled?: boolean;
}

export function CountrySearch({
  countries,
  value,
  onSelect,
  disabled,
}: CountrySearchProps) {
  const selected = countries.find((c) => c.code === value) ?? null;

  return (
    <Combobox
      items={countries}
      autoHighlight
      value={selected}
      onValueChange={(country: Country | null) => {
        if (country) onSelect(country.code);
      }}
      itemToStringLabel={(c: Country) => c.name}
      isItemEqualToValue={(a: Country, b: Country) => a.code === b.code}
    >
      <ComboboxInput
        placeholder="Search a country…"
        aria-label="Search a country"
        className="w-full sm:w-72"
        disabled={disabled}
      />
      <ComboboxContent>
        <ComboboxEmpty>No country found.</ComboboxEmpty>
        <ComboboxList>
          {(country: Country) => (
            <ComboboxItem key={country.code} value={country}>
              <span aria-hidden="true">{flagEmoji(country.code)}</span>
              {country.name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
