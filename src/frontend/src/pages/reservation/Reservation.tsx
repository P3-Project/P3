import NewReservationForm from "./NewReservationForm";
import UpcomingReservations from "./UpcomingReservations";
import EarlierReservations from "./EarlierReservations";
import { useUpcomingReservations } from "../../features/Reservation/useReservations";

// Today's date as "yyyy-mm-dd" in local time
function todayIso() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

// The reservation page: new reservation on the left, today's guests on the right.
export default function Reservation() {
  const date = todayIso();
  const { data: reservations = [], isLoading, isError } = useUpcomingReservations(date);

  return (
    // max-w-7xl: on a big PC screen the tables stay readable instead of stretching across 1900 px.
    // Side by side only from xl (1280 px): below that the list would be too narrow for its buttons,
    // so the form goes on top and the list gets the full width (e.g. an iPad, 1180 px).
    <div className="mx-auto max-w-7xl space-y-6">
    <div className="grid items-start gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <NewReservationForm />

        {isLoading && <p>Indlæser reservationer...</p>}
        {isError && <p>Kunne ikke hente reservationer.</p>}
        {!isLoading && !isError && <UpcomingReservations reservations={reservations} />}
      </div>

      <EarlierReservations today={date} />
    </div>
  );
}