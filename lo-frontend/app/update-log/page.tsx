"use client";

import Link from "next/link";
import LoadingScreen from "../../components/LoadingScreen";
import Choice from "../../components/Choice";
import PopUpDialog from "../../components/PopUpDialog";
import { labelStyles, primaryButtonStyles, secondaryButtonStyles } from "../../components/styles";
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from "react";
import { SleepLogProps } from "../../type";
import { useQuery, useQueryClient } from "@tanstack/react-query";

// empty on vercel, so calls go to /api on the same site and vercel passes them to azure
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

// same as boxStyles, just without the brighter border on hover
const sectionStyles = "rounded-2xl border border-line bg-field p-4 md:p-5 xl:p-6";

const inputStyles =
  "mt-2 h-12 md:h-11 xl:h-12 w-full rounded-xl border border-line bg-night px-4 md:px-3 xl:px-4 text-base md:text-sm xl:text-base text-strong tabular-nums scheme-dark focus:border-strong focus:outline-none";

// small text under the 1 to 10 rows, like "Awful ... Great"
const hintStyles = "mt-2 flex justify-between text-xs text-muted";

const oneToTen = Array.from({ length: 10 }, (_, i) => String(i + 1));

// these match the backend enums, 0 to 3
const durations = ["None", "< 30 min", "30–60 min", "60+ min"];

function UpdateLogForm() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  const queryClient = useQueryClient();
  // what went wrong, null means there's nothing to show
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showUpdatedDialog, setShowUpdatedDialog] = useState(false);

  // no id in the url means there's nothing to edit, so go home.
  // no message, the page is still loading so there's nowhere to show one
  useEffect(() => {
    if (!id) {
      router.push("/home");
    }
  }, [id, router]);

  const fetchLogData = async (): Promise<SleepLogProps> => {
    const response = await fetch(`${API_URL}/api/sleeplogs/${id}`, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Failed to fetch log data");
    }

    return response.json();
  };

  const { data: logData, isLoading, isError } = useQuery({
    queryKey: ["sleep-log-update", id],
    queryFn: fetchLogData,
    // only fetch once we actually have an id
    enabled: !!id,
  });

  // same as the log page, just PUT to this log's id instead of POST
  const handleUpdateSleepLog = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // clear the last error so an old one doesn't hang around
    setErrorMessage(null);
    // read every input in the form by its name
    const formData = new FormData(event.currentTarget);
    // the date never changes, so take it from the log itself
    const date = logData!.date;
    const bedtime = formData.get("bedtime");
    const wakeUpTime = formData.get("wakeUpTime");
    const quality = formData.get("quality");
    const caffeineAfter3pm = formData.get("caffeineAfter3pm");
    const exercised = formData.get("exercised");
    const stressLevel = formData.get("stressLevel");
    const screenTimeBeforeBed = formData.get("screenTimeBeforeBed");
    const afternoonNapDuration = formData.get("afternoonNapDuration");

    // if bedtime is later than wake up time, they went to bed the night before
    let bedDay = date;
    if (bedtime! > wakeUpTime!) {
      const newDate = new Date(`${date}T00:00`);
      newDate.setDate(newDate.getDate() - 1);
      bedDay = newDate.toLocaleDateString("en-CA");
    }

    if (!quality) {
      setErrorMessage("Pick how well you slept.");
      return;
    }

    const body = {
      // glue date and time together, like "2026-11-02T09:00"
      bedtime: `${bedDay}T${bedtime}`,
      wakeUpTime: `${date}T${wakeUpTime}`,
      quality: Number(quality),
      caffeineAfter3pm: caffeineAfter3pm ? caffeineAfter3pm === "true" : null,
      exercised: exercised ? exercised === "true" : null,
      stressLevel: stressLevel ? Number(stressLevel) : null,
      screenTimeBeforeBed: screenTimeBeforeBed ? Number(screenTimeBeforeBed) : null,
      afternoonNapDuration: afternoonNapDuration ? Number(afternoonNapDuration) : null,
    };

    try {
      const response = await fetch(`${API_URL}/api/sleeplogs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      // the backend sends back a plain message, like when the month is locked
      if (response.status === 400) {
        setErrorMessage(await response.text());
        return;
      }

      if (!response.ok) {
        setErrorMessage("Failed to update. Please try again.");
        console.error("Error response:", await response.text());
        return;
      }

      queryClient.invalidateQueries({ queryKey: ["sleepLogs"] });
      queryClient.invalidateQueries({ queryKey: ["latest-log"] });
      // this log changed too, and the backend wiped its coach feedback, so both need fetching again
      queryClient.invalidateQueries({ queryKey: ["sleep-log-update", id] });
      queryClient.invalidateQueries({ queryKey: ["coach-feedback"] });
      // the popup's OK button takes them home
      setShowUpdatedDialog(true);
    }
    catch (error) {
      console.error("Error updating log:", error);
      setErrorMessage("We can't reach the server right now. Try again in a minute.");
    }
  };

  if (isError) {
    return <p>Couldn&rsquo;t load this night. Try again in a minute.</p>;
  }

  if (isLoading || !logData) { 
    return <LoadingScreen />;
  }

  return (
    <main className="flex min-h-screen flex-col">
      {showUpdatedDialog && (
        <PopUpDialog
          title="Night updated"
          message="Your changes are saved."
          firstButtonText="Done"
          onFirstButtonClick={() => {
            // close it before leaving, so it's not still open next time they come back
            setShowUpdatedDialog(false);
            // back to where they came from, home or the dashboard
            router.back();
          }}
        />
      )}

      {/* something went wrong, OK closes it so they can fix the form */}
      {errorMessage && (
        <PopUpDialog
          title="Couldn't update this night"
          message={errorMessage}
          firstButtonText="OK"
          onFirstButtonClick={() => setErrorMessage(null)}
        />
      )}

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 md:px-8 xl:px-20 py-4 md:py-5">
        <p className="text-xl md:text-2xl font-bold tracking-tight">Lights Off</p>
        <Link href="/home" className="text-sm xl:text-base font-semibold text-muted transition-colors hover:text-strong">
          Back to home
        </Link>
      </header>

      {/* a fresh form for each night, so the last night's answers don't stay */}
      <form key={logData.sleepLogId} onSubmit={handleUpdateSleepLog} className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 md:px-0 pt-4 xl:pt-2 pb-10 md:pb-8">
        <h1 className="text-3xl md:text-4xl leading-tight font-semibold tracking-tight">
          Update this night
        </h1>

        {/* the night, the only bit they have to fill in */}
        <section className={`${sectionStyles} mt-6 xl:mt-8`}>
          <div className="flex flex-col gap-5 xl:gap-6">
            {/* the date can't be changed, so just show it */}
            <div>
              <p className={labelStyles}>Date</p>
              <p className="mt-2 text-base xl:text-lg text-strong">
                {new Date(`${logData.date}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:gap-4">
              <label>
                <span className={labelStyles}>Went to bed</span>
                <input type="time" name="bedtime" required className={inputStyles} defaultValue={logData.bedtime.slice(11, 16)} />
              </label>
              <label>
                <span className={labelStyles}>Woke up</span>
                <input type="time" name="wakeUpTime" required className={inputStyles} defaultValue={logData.wakeUpTime.slice(11, 16)} />
              </label>
            </div>

            <div>
              <p className={labelStyles}>Sleep quality</p>
              <div className="mt-2 grid grid-cols-10 gap-1 xl:gap-2">
                {oneToTen.map((n) => (
                  <Choice key={n} name="quality" value={n} label={n} defaultChecked={logData.quality === Number(n)} />
                ))}
              </div>
              <p className={hintStyles}>
                <span>Awful</span>
                <span>Great</span>
              </p>
            </div>
          </div>
        </section>

        {/* your day stays closed until they click it, <details> opens and closes by itself */}
        <details className={`${sectionStyles} mt-3 xl:mt-4`}>
          <summary className="hover:cursor-pointer">
            <span className="text-base xl:text-lg font-semibold">Add more about your day</span>
            <span className="text-sm md:text-xs xl:text-sm text-muted"> (optional)</span>
          </summary>

          <div className="mt-6 flex flex-col gap-5 xl:gap-6">
            {/* yes/no ones next to each other */}
            <div className="grid grid-cols-2 gap-3 xl:gap-4">
              <div>
                <p className={labelStyles}>Caffeine after 3pm</p>
                <div className="mt-2 grid grid-cols-2 gap-1 xl:gap-2">
                  <Choice name="caffeineAfter3pm" value="true" label="Yes" defaultChecked={logData.caffeineAfter3pm === true} />
                  <Choice name="caffeineAfter3pm" value="false" label="No" defaultChecked={logData.caffeineAfter3pm === false} />
                </div>
              </div>
              <div>
                <p className={labelStyles}>Exercised</p>
                <div className="mt-2 grid grid-cols-2 gap-1 xl:gap-2">
                  <Choice name="exercised" value="true" label="Yes" defaultChecked={logData.exercised === true} />
                  <Choice name="exercised" value="false" label="No" defaultChecked={logData.exercised === false} />
                </div>
              </div>
            </div>

            <div>
              <p className={labelStyles}>Stress level</p>
              <div className="mt-2 grid grid-cols-10 gap-1 xl:gap-2">
                {oneToTen.map((n) => (
                  <Choice key={n} name="stressLevel" value={n} label={n} defaultChecked={logData.stressLevel === Number(n)} />
                ))}
              </div>
              <p className={hintStyles}>
                <span>Calm</span>
                <span>Very stressed</span>
              </p>
            </div>

            <div>
              <p className={labelStyles}>Screen time before bed</p>
              <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-1 xl:gap-2">
                {durations.map((label, i) => (
                  <Choice key={label} name="screenTimeBeforeBed" value={String(i)} label={label} defaultChecked={logData.screenTimeBeforeBed === i} />
                ))}
              </div>
            </div>

            <div>
              <p className={labelStyles}>Afternoon nap</p>
              <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-1 xl:gap-2">
                {durations.map((label, i) => (
                  <Choice key={label} name="afternoonNapDuration" value={String(i)} label={label} defaultChecked={logData.afternoonNapDuration === i} />
                ))}
              </div>
            </div>
          </div>
        </details>

        {/* stacked on phones, next to each other from md up */}
        <div className="mt-6 xl:mt-8 flex flex-col-reverse md:flex-row md:justify-end gap-3 xl:gap-4">
          <Link href="/home" className={`${secondaryButtonStyles} hover:-translate-y-1`}>
            Cancel
          </Link>
          <button type="submit" className={`${primaryButtonStyles} hover:-translate-y-1`}>
            Update
          </button>
        </div>
      </form>
    </main>
  );
}

// useSearchParams needs a Suspense around it, so Next knows what to show before it reads the url
export default function UpdateLogPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <UpdateLogForm />
    </Suspense>
  );
}
