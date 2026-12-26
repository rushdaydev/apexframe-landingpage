import { useState } from 'react';
import { FaqAndFooterSection } from '@/components/studio/FaqAndFooterSection';
import { HeroSection } from '@/components/studio/HeroSection';
import { Navbar } from '@/components/studio/Navbar';
import { PilotIntakeDialog } from '@/components/studio/PilotIntakeDialog';
import { PricingSection } from '@/components/studio/PricingSection';
import { ProcessAndProofSection } from '@/components/studio/ProcessAndProofSection';
import { SamplesSection } from '@/components/studio/SamplesSection';
import type { AddonId, PackageId } from '@/lib/pricing';

export default function App() {
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<PackageId>('pilot');
  const [selectedAddons, setSelectedAddons] = useState<AddonId[]>([]);

  function handleOpenIntake(
    packageId: PackageId = 'pilot',
    addons: AddonId[] = []
  ) {
    setSelectedPackageId(packageId);
    setSelectedAddons(addons);
    setIntakeOpen(true);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar onOpenIntake={handleOpenIntake} />

      <main>
        <HeroSection onOpenIntake={handleOpenIntake} />
        <SamplesSection />
        <PricingSection onOpenIntake={handleOpenIntake} />
        <ProcessAndProofSection />
        <FaqAndFooterSection onOpenIntake={handleOpenIntake} />
      </main>

      <PilotIntakeDialog
        open={intakeOpen}
        onOpenChange={setIntakeOpen}
        packageId={selectedPackageId}
        initialAddons={selectedAddons}
      />
    </div>
  );
}
