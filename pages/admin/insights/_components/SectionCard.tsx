import { useId, type ReactNode } from "react";

type Props = {
  title: string;
  help?: string;
  action?: ReactNode;
  children: ReactNode;
};

const SectionCard = ({ title, help, action, children }: Props) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id={id} className="text-lg font-bold text-gray-900">
            {title}
          </h2>
          {help && <p className="mt-1 text-sm text-gray-500">{help}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
};

export default SectionCard;
