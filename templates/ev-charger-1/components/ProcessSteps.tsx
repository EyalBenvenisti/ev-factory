import { ProcessStep } from "@/lib/siteConfig";

interface ProcessStepsProps {
  steps: ProcessStep[];
}

export default function ProcessSteps({ steps }: ProcessStepsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
      {steps.map((step, idx) => (
        <div key={idx} className="relative text-center">
          {/* Step number */}
          <div className="w-14 h-14 mx-auto mb-4 bg-primary-600 text-white rounded-full flex items-center justify-center text-xl font-bold">
            {idx + 1}
          </div>

          {/* Connector line (not on last item) */}
          {idx < steps.length - 1 && (
            <div className="hidden lg:block absolute top-7 left-[calc(50%+2rem)] w-[calc(100%-4rem)] h-0.5 bg-primary-200" />
          )}

          <h3 className="text-lg font-bold text-gray-900 mb-2">{step.title}</h3>
          <p className="text-gray-600 text-sm">{step.description}</p>
        </div>
      ))}
    </div>
  );
}
