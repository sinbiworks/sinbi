import type { FeatureSavedFile } from "@/lib/api-contract";

const formatCount = (count: number) => count.toLocaleString("ko-KR");

export function FilePreview({ file }: { file: FeatureSavedFile }) {
  const { preview } = file;
  const shownRows = preview ? preview.rows.length : 0;

  return (
    <figure className="min-w-0">
      <figcaption className="text-sm">
        <span className="font-semibold break-all">{file.filename}</span>
        {preview && (
          <span className="text-muted-foreground tabular-nums">
            {" "}· {formatCount(preview.row_count)}행 · {formatCount(preview.column_count)}열
          </span>
        )}
      </figcaption>

      {preview ? (
        <>
          <div className="mt-3 max-h-[28rem] overflow-auto rounded-xl border">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="sticky top-0 bg-muted">
                <tr>
                  {preview.columns.map((column, index) => (
                    <th key={index} scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-t">
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="px-3 py-2.5 whitespace-nowrap">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {shownRows < preview.row_count ? `앞 ${shownRows}행만 보여줍니다. ` : ""}엑셀은 첫 번째 시트를 읽습니다.
          </p>
        </>
      ) : (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {file.preview_error ?? "미리보기를 만들지 못했습니다."} 파일은 저장되었습니다.
        </p>
      )}
    </figure>
  );
}
