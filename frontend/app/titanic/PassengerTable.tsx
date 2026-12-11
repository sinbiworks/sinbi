const PASSENGER_DETAILS_HEADERS = [
  "객실 등급",
  "이름",
  "성별",
  "나이",
  "동승 형제자매·배우자 수",
  "동승 부모·자녀 수",
  "승선권 번호",
  "운임",
  "객실 번호",
  "승선 항구",
];

export function PassengerTable({
  title,
  includeSurvival = true,
}: {
  title: string;
  includeSurvival?: boolean;
}) {
  const headers = [
    "승객 번호",
    ...(includeSurvival ? ["생존 여부"] : []),
    ...PASSENGER_DETAILS_HEADERS,
  ];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-4">
      <h1 id="passenger-table-title" className="mb-4 text-2xl font-bold">{title}</h1>
      <div className="overflow-x-auto rounded-xl border">
        <table aria-labelledby="passenger-table-title" className="w-full text-sm">
          <thead className="bg-muted">
            <tr>
              {headers.map((header) => (
                <th key={header} scope="col" className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody />
        </table>
      </div>
    </main>
  );
}
