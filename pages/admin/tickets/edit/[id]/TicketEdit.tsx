import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getProductInfo,
  seedProduct,
  updateProductInfo,
} from "@/graphql/product";
import PageContainer from "@/components/PageContainer";
import MascotLoader from "@/components/MascotLoader";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import TicketEditForm from "@/pages/admin/tickets/_components/TicketEditForm";
import { ProductInfoT, UpdateProductPayloadT } from "@/types/product.type";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { getErrMsg } from "@/util/initData";
import { invalidateTicketData } from "@/util/invalidateTicketData";
import { Button } from "@/components/ui/button";
import BackBtn from "@/components/BackBtn";
import RelatedTicketsCarousel from "@/pages/web/ticket/_components/RelatedTicketsCarousel";
import ReviewActions from "@/components/ReviewActions";
import {
  Staged,
  handleConflict,
  isConflict,
  stagedList,
  useProductContent,
} from "@/pages/content/_components/SupplierUpdatesPanel";
import { updateProductContent } from "@/graphql/contentEditor";
import SupplierAttentionBanner from "@/components/SupplierAttentionBanner";
import { errorCode } from "@/graphql/contentEditorReview";
import { refreshSupplierAttention } from "@/hooks/useSupplierAttentionDismiss";

const AdminTicketEdit = () => {
  const [refresh, setRefresh] = useState(false);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitLoading,setSubmitLoading] = useState(false);

  const content = useProductContent(id ?? "");
  const qc = useQueryClient();
  const [staged, setStaged] = useState<Staged>({});
  const hasEdits = useRef<() => boolean>(() => false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["ticket", id],
    queryFn: () => getProductInfo(id!, true),
    enabled: !!id,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <MascotLoader label="Loading ticket..." />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        className="min-h-[60vh]"
        title="Error Loading Ticket"
        description="We couldn't load the ticket details. Please try again later."
      >
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
        >
          Retry
        </button>
      </EmptyState>
    );
  }

  const handleSave = async (
    formData: UpdateProductPayloadT
  ): Promise<true | void> => {
    try {
      if(submitLoading) return;
      setSubmitLoading(true);
      let updatedFormData = { ...(formData as UpdateProductPayloadT) };

      if (updatedFormData.media && Array.isArray(updatedFormData.media)) {
        const processedMedia = [];

        for (const mediaItem of updatedFormData.media) {
          // If mediaItem.path starts with 'blob:' or 'data:', it means it hasn't been uploaded yet
          if (
            mediaItem.path &&
            (mediaItem.path.startsWith("blob:") ||
              mediaItem.path.startsWith("data:"))
          ) {
            // This means it's a local file that needs to be uploaded
            // Since we don't have direct access to the file object here,
            // we'll need to handle this differently.
            // In a real scenario, we'd pass the actual files from the form
            processedMedia.push(mediaItem); // For now, just add the original
          } else {
            // Already a processed URL, add as is
            processedMedia.push(mediaItem);
          }
        }

        updatedFormData = {
          ...updatedFormData,
          media: processedMedia,
        };
      }

      await updateProductInfo(updatedFormData as UpdateProductPayloadT);
      await invalidateTicketData(qc, id); // saved even if the supplier-update step below stops early
      if (Object.keys(staged).length) {
        try {
          await updateProductContent({ id, resolutions: stagedList(staged) });
        } catch (err) {
          // The ticket edits above are saved; stay on the page so the owner can re-decide the changed field.
          if (!isConflict(err)) throw err;
          await handleConflict(qc, id!, setStaged);
          return true; // the form stays open: what was saved is the new baseline
        }
      }
      await invalidateTicketData(qc, id);
      toast.success("Successfully Updated !");
      navigate("/tickets");
    } catch (err) {
      toast.error(getErrMsg(err, "message"));
      // Only the warning reloads: the unsaved edits stay in the form.
      if (errorCode(err) === "REMOVED_BY_SUPPLIER") refreshSupplierAttention(qc);
    } finally {
     setTimeout(() => {
      setSubmitLoading(false);
     },3000)
    }
  };

  const handleCancel = () => {
    if (location.key !== "default") navigate(-1);
    else navigate("/tickets");
  };

  const handleRefresh = async () => {
    if (!id) return;
    const unsaved = hasEdits.current() || Object.keys(staged).length > 0;
    if (unsaved && !window.confirm("You have unsaved changes. Refresh from the supplier and lose them?")) return;
    setRefresh(true);
    try {
      const res: any = await seedProduct(id);
      if (res.data) {
        toast.success("Successfully Refreshed !");
        // Reload so the form picks up the supplier-synced data.
        window.location.reload();
      }
    } catch (err) {
      toast.error(getErrMsg(err, "message"));
      refreshSupplierAttention(qc); // the API may just have learned that the supplier removed this ticket
    } finally {
      setRefresh(false);
    }
  };

  return (
    <PageContainer>
      <BackBtn route="/tickets" title="Back to Tickets" preserveParams={true} popHistory />
      <PageHeader title={data?.name} des="Modify the ticket details below." />

      <ReviewActions
        productId={data.id}
        status={content.data?.contentReviewStatus}
        submittedAt={content.data?.contentReviewSubmittedAt}
      />

      <SupplierAttentionBanner productId={data.id} />

      <div className="w-full flex  mb-6">
        <Button size="lg" disabled={refresh} onClick={handleRefresh}>
          {refresh ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <TicketEditForm
          staged={staged}
          hasEdits={hasEdits}
          onStage={(sid, res) =>
            setStaged((prev) => {
              const n = { ...prev };
              if (res) n[sid] = res;
              else delete n[sid];
              return n;
            })
          }
          key={String(data.isPublished)} // approve publishes: remount so a later Save does not unpublish
          mode="edit"
          loading={submitLoading}
          initialValues={data as ProductInfoT}
          onSubmit={handleSave}
          onCancel={handleCancel}
        />
        {data && (
         <RelatedTicketsCarousel ticketId={data.id} isPublished={data.isPublished} />
      )}
      </div>
      
    </PageContainer>
  );
};

export default AdminTicketEdit;
