import { useChristmasCountdown } from "../../hooks/useChristmasCountdown";

export function ChristmasCountdown() {
  const { days, hours, minutes, seconds, arrived } = useChristmasCountdown();

  if (arrived) {
    return (
      <p className="max-w-[16ch] text-2xl leading-snug font-semibold text-gold">
        Noël est arrivé. Bienvenue dans la fête !
      </p>
    );
  }
  const units = [
    { value: days, label: days > 1 ? "jours" : "jour" },
    { value: hours, label: hours > 1 ? "heures" : "heure" },
    { value: minutes, label: "minutes" },
    { value: seconds, label: "secondes" },
  ];
  return (
    <div role="timer" aria-label={`${days} ${days > 1 ? "jours" : "jour"} et ${hours} ${hours > 1 ? "heures" : "heure"} avant Noël`}>
      <p className="mb-2 text-sm text-mist wide:mb-4">Avant le 25 décembre 2026</p>
      <div aria-hidden className="grid grid-cols-[repeat(4,auto)] justify-between gap-x-4 wide:justify-end wide:gap-x-[1.5vw]">
        {units.map(({ value, label }, i) => {
          const text = String(value).padStart(2, "0");
          return (
            <div key={i}>
              <div
                className={`flex text-[1.75rem] leading-none font-semibold wide:text-[clamp(1.5rem,2.7vw,3rem)] ${i === 3 ? "text-gold" : "text-snow"}`}
              >
                {[...text].map((d, k) => (
                  <span key={k} className="inline-block w-[0.68em] text-center">
                    <span key={d} className="digit">
                      {d}
                    </span>
                  </span>
                ))}
              </div>
              <div className="mt-1.5 text-[0.75rem] text-mist wide:mt-2.5">{label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
