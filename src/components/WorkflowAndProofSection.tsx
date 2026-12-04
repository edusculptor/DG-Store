const WORKFLOW_STEPS = [
  {
    index: '01.',
    title: 'Tap Any Smartphone',
    body: 'Hold the DG Store card or countertop standee near the top of any iPhone or Android device. The tuned 13.56 MHz NTAG215 antenna triggers instantaneously without apps or camera setup.',
  },
  {
    index: '02.',
    title: 'Direct Google Review Launch',
    body: 'Your customer lands directly on your Google Business Profile 5-star review composer—no searching, no login confusion, and no friction at checkout.',
  },
  {
    index: '03.',
    title: 'QR Backup & Custom Branding',
    body: 'Match your business brand colors across every card, standee, and table disc. Update your destination link anytime without replacing physical hardware.',
  },
];

export function WorkflowAndProofSection() {
  return (
    <section id="how-it-works" className="py-16 px-6 bg-white border-b border-[#E4E4DF]">
      <div className="max-w-[1200px] mx-auto">
        {/* Real-World Tap Showcase + Physical Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 rounded-xl border border-[#E4E4DF] bg-white overflow-hidden">
            <img
              src="/assets/aistudio/Contactless_Google_Review_Card_Showcase_870ee274.png"
              alt="Contactless Google Review NFC card tapped with a smartphone on a business counter"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover min-h-[280px]"
            />
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#52545C]">
                Zero-Friction Customer Experience
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
                From Checkout Counter to 5-Star Review in 3 Seconds
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.index}
                  className="rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-5"
                >
                  <h3 className="font-display text-base font-semibold text-[#111214]">
                    {step.index} {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#52545C] leading-relaxed">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
