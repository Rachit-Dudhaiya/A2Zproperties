import { useState } from "react";
import { Clock, Plus, RotateCcw, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL_TIME_SLOTS, TIME_SLOTS_EVENING, TIME_SLOTS_MORNING } from "@/lib/data";
import { getSlotsInRange } from "@/lib/properties";

interface VisitSlotScheduleEditorProps {
  mode: "default" | "custom";
  slots: string[];
  onChange: (next: { mode: "default" | "custom"; slots: string[] }) => void;
}

export default function VisitSlotScheduleEditor({
  mode,
  slots,
  onChange,
}: VisitSlotScheduleEditorProps) {
  const [rangeStart, setRangeStart] = useState("10:00 AM");
  const [rangeEnd, setRangeEnd] = useState("1:00 PM");

  const selectedSet = new Set(slots);

  const addSlots = (incoming: string[]) => {
    const merged = new Set([...slots, ...incoming]);
    onChange({
      mode: "custom",
      slots: ALL_TIME_SLOTS.filter((s) => merged.has(s)),
    });
  };

  const toggleSlot = (slot: string) => {
    const next = new Set(slots);
    if (next.has(slot)) {
      next.delete(slot);
    } else {
      next.add(slot);
    }
    onChange({
      mode: "custom",
      slots: ALL_TIME_SLOTS.filter((s) => next.has(s)),
    });
  };

  const handleAddRange = () => {
    const rangeSlots = getSlotsInRange(rangeStart, rangeEnd);
    if (rangeSlots.length > 0) {
      addSlots(rangeSlots);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onChange({ mode: "default", slots })}
          className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
            mode === "default"
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border bg-background hover:border-primary/40"
          }`}
        >
          <div
            className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
              mode === "default" ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50"
            }`}
          >
            {mode === "default" && <Check className="h-2.5 w-2.5" />}
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">All Default Slots Available</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              10:00 AM – 1:00 PM &amp; 4:00 PM – 10:00 PM (all {ALL_TIME_SLOTS.length} slots)
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onChange({
              mode: "custom",
              slots: slots.length > 0 ? slots : [...TIME_SLOTS_MORNING],
            })
          }
          className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
            mode === "custom"
              ? "border-primary bg-primary/5 ring-1 ring-primary"
              : "border-border bg-background hover:border-primary/40"
          }`}
        >
          <div
            className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
              mode === "custom" ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50"
            }`}
          >
            {mode === "custom" && <Check className="h-2.5 w-2.5" />}
          </div>
          <div>
            <div className="text-xs font-bold text-foreground">Custom Time Slots Only</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Only selected time slots will be bookable for this property
            </div>
          </div>
        </button>
      </div>

      {mode === "custom" && (
        <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 space-y-4">
          {/* Range Picker */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              Add Available Time Range (e.g. 10:00 AM to 1:00 PM, 6:00 PM to 8:00 PM)
            </Label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Select value={rangeStart} onValueChange={setRangeStart}>
                <SelectTrigger className="h-10 bg-background text-xs sm:w-36">
                  <SelectValue placeholder="From" />
                </SelectTrigger>
                <SelectContent>
                  {ALL_TIME_SLOTS.map((s) => (
                    <SelectItem key={`start-${s}`} value={s} className="text-xs">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <span className="text-xs text-muted-foreground text-center">to</span>

              <Select value={rangeEnd} onValueChange={setRangeEnd}>
                <SelectTrigger className="h-10 bg-background text-xs sm:w-36">
                  <SelectValue placeholder="To" />
                </SelectTrigger>
                <SelectContent>
                  {ALL_TIME_SLOTS.map((s) => (
                    <SelectItem key={`end-${s}`} value={s} className="text-xs">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button type="button" size="sm" onClick={handleAddRange} className="h-10 px-4 text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Range
              </Button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => addSlots(getSlotsInRange("10:00 AM", "1:00 PM"))}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-background border border-border hover:border-primary/50 transition-colors"
              >
                + 10 AM – 1 PM
              </button>
              <button
                type="button"
                onClick={() => addSlots(getSlotsInRange("6:00 PM", "8:00 PM"))}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-background border border-border hover:border-primary/50 transition-colors"
              >
                + 6 PM – 8 PM
              </button>
              <button
                type="button"
                onClick={() => addSlots(getSlotsInRange("4:00 PM", "10:00 PM"))}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-background border border-border hover:border-primary/50 transition-colors"
              >
                + 4 PM – 10 PM
              </button>
              <button
                type="button"
                onClick={() => onChange({ mode: "custom", slots: [] })}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-background border border-border text-destructive hover:border-destructive/50 transition-colors ml-auto inline-flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                Clear
              </button>
            </div>
          </div>

          {/* Individual Morning / Evening Slot Toggles */}
          <div className="space-y-3 pt-2 border-t border-border/60">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Active Slots ({slots.length} selected)</span>
              {slots.length === 0 && (
                <span className="text-destructive text-[11px] font-medium">
                  Select at least 1 slot or choose All Default Slots
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Morning (10:00 AM – 1:00 PM)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TIME_SLOTS_MORNING.map((s) => {
                  const active = selectedSet.has(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSlot(s)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                Evening (4:00 PM – 10:00 PM)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TIME_SLOTS_EVENING.map((s) => {
                  const active = selectedSet.has(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSlot(s)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
