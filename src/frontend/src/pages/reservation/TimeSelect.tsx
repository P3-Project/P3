import { TIME_SLOTS } from "../../features/Reservation/timeSlots";

type TimeSelectProps = {
  name: string;
  value: string; // "HH:mm", or "" when nothing is chosen
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  disabled?: boolean;
};

// A list of the bookable times (every 15 minutes in opening hours) instead of the browser's
// time field. The browser's field suggests the exact time right now (e.g. 19:14) and then
// rejects it, because only quarter hours are allowed. Here only valid times can be chosen.
export default function TimeSelect({ name, value, onChange, className, disabled }: TimeSelectProps) {
  // An old reservation may have a time that is not in the list (e.g. made before this change).
  // Keep it as an option, so the field shows it instead of going blank.
  const options = value && !TIME_SLOTS.includes(value) ? [value, ...TIME_SLOTS] : TIME_SLOTS;

  return (
    <select name={name} value={value} onChange={onChange} disabled={disabled} className={className}>
      <option value="">Vælg tid</option>
      {options.map((time) => (
        <option key={time} value={time}>
          {time}
        </option>
      ))}
    </select>
  );
}