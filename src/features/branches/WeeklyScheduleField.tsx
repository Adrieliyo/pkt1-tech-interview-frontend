import type { ScheduleEntryInputDto, ScheduleDay } from "../../types/branch";
import { SCHEDULE_DAY_LABEL, SCHEDULE_DAY_ORDER } from "../../types/branch";

type WeeklyScheduleFieldProps = {
  schedule: ScheduleEntryInputDto[];
  entryErrors: Partial<Record<ScheduleDay, string>>;
  onChange: (schedule: ScheduleEntryInputDto[]) => void;
};

export function WeeklyScheduleField({
  schedule,
  entryErrors,
  onChange,
}: WeeklyScheduleFieldProps) {
  const updateEntry = (
    day: ScheduleDay,
    changes: Partial<ScheduleEntryInputDto>,
  ) => {
    onChange(
      schedule.map((entry) =>
        entry.dayOfWeek === day ? { ...entry, ...changes } : entry,
      ),
    );
  };

  return (
    <div className="space-y-2">
      {SCHEDULE_DAY_ORDER.map((day) => {
        const entry = schedule.find((item) => item.dayOfWeek === day);
        if (!entry) return null;

        const error = entryErrors[day];

        return (
          <div
            key={day}
            className="rounded-xl border border-slate-200 px-4 py-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="w-24 shrink-0 text-sm font-medium text-slate-900">
                {SCHEDULE_DAY_LABEL[day]}
              </span>

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={entry.isClosed}
                  onChange={(e) =>
                    updateEntry(day, {
                      isClosed: e.target.checked,
                      opensAt: e.target.checked ? null : entry.opensAt,
                      closesAt: e.target.checked ? null : entry.closesAt,
                    })
                  }
                  className="size-4 rounded border-slate-300"
                />
                Cerrado
              </label>

              <div className="flex flex-1 items-center gap-2">
                <input
                  type="time"
                  value={entry.opensAt ? entry.opensAt.slice(0, 5) : ""}
                  disabled={entry.isClosed}
                  onChange={(e) =>
                    updateEntry(day, {
                      opensAt: e.target.value ? `${e.target.value}:00` : null,
                    })
                  }
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                />
                <span className="text-sm text-slate-400">—</span>
                <input
                  type="time"
                  value={entry.closesAt ? entry.closesAt.slice(0, 5) : ""}
                  disabled={entry.isClosed}
                  onChange={(e) =>
                    updateEntry(day, {
                      closesAt: e.target.value ? `${e.target.value}:00` : null,
                    })
                  }
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                />
              </div>
            </div>

            {error ? (
              <p className="mt-2 text-xs text-red-600">{error}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
