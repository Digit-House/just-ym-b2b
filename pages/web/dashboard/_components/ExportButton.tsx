import { useState } from "react";
import { toast } from "sonner";
import ButtonSpinner from "@/components/ButtonSpinner";
import { Button } from "@/components/ui/button";
import { generateReport } from "@/graphql/report";
import { reportRange } from "@/lib/period";
import type { GenReportResT } from "@/types/report.type";
import { getErrMsg } from "@/util/initData";

type Props = { from: string; to: string; selfSale: boolean };

const ExportButton = ({ from, to, selfSale }: Props) => {
  const [loading, setLoading] = useState(false);

  const download = async () => {
    try {
      setLoading(true);
      const res: any = await generateReport({ ...reportRange({ from, to }), selfSale });
      const file: GenReportResT = res.data.generateReport;
      const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: file.contentType || "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${file.filename}.${file.extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Export CSV successful");
    } catch (err: any) {
      toast.error(getErrMsg(err, "message"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={download} disabled={loading} className="h-[54px]">
      {loading && <ButtonSpinner />}
      {loading ? "Exporting..." : "Export CSV"}
    </Button>
  );
};

export default ExportButton;
