import { Suspense } from "react";
import { buildTimelineEvent } from "../operatingLayer.js";
import JourneyFallback from "./JourneyFallback.jsx";
import { clearSharedJourneyParams, normalizeJourneyEntryUrl, resolveRoleLabel } from "./journeyAccess.js";
import {
  CarCompInternalPrototype,
  CarTloInternalPrototype,
  CargoInternalFlow,
  EduProtectInternalPrototype,
  InternalOperatingShell,
  LifeGuardInternalPrototype,
  MotorInternalPrototype,
  MotorLatestExact,
  PropertySafeBrdPage,
  PropertyPrototype,
  ReviewWorkbench,
  SelfCarePortalBridge,
  StaffWorkspacePortal,
  TravelSafeInternalPrototype,
  TripGuardInternalPrototype,
} from "./lazyJourneys.js";

export default function JourneyRouter({
  resolvedActiveJourney,
  sessionRole,
  activeSessionName,
  activeSessionProfile,
  isAuthenticatedCustomerSession,
  onSelectRole,
  operatingRecords,
  updateOperatingRecord,
  getActiveRecord,
  setActiveTransactionId,
  setActiveJourney,
  exitSharedJourneyToProducts,
  externalAccountMenuItems,
  onLogout,
  fallback = null,
}) {
  const buildShell = (journeyKey, nodeFactory) => {
    const activeRecord = getActiveRecord(journeyKey);
    return (
      <Suspense fallback={<JourneyFallback />}>
        <InternalOperatingShell
          record={activeRecord}
          onUpdateRecord={(patch) =>
            updateOperatingRecord(activeRecord.id, {
              ...patch,
              owner: sessionRole === "internal" ? activeSessionName : activeRecord.owner,
              timeline: patch.timeline || [buildTimelineEvent("Status transaksi diperbarui.", activeSessionName), ...activeRecord.timeline],
            })
          }
          onOpenWorkbench={() => openJourney("review-internal")}
          sessionName={activeSessionName}
        >
          {nodeFactory(activeRecord, (signal) => {
            const signalChanged =
              (signal.status || "") !== (activeRecord.status || "") ||
              (signal.reason || "") !== (activeRecord.reason || "") ||
              (signal.notes || "") !== (activeRecord.notes || "") ||
              JSON.stringify(signal.authority || null) !== JSON.stringify(activeRecord.authority || null) ||
              JSON.stringify(signal.flags || []) !== JSON.stringify(activeRecord.flags || []);

            updateOperatingRecord(activeRecord.id, {
              ...signal,
              owner: activeSessionName,
              timeline:
                signal.timeline ||
                (signalChanged && (signal.status || signal.reason)
                  ? [buildTimelineEvent(signal.reason || "Status transaksi diperbarui.", activeSessionName), ...activeRecord.timeline]
                  : activeRecord.timeline),
            });
          })}
        </InternalOperatingShell>
      </Suspense>
    );
  };

  const openJourney = (target) => {
    clearSharedJourneyParams();
    normalizeJourneyEntryUrl(target);
    setActiveJourney(target);
  };
  const internalMenuHandlers = {
    onOpenWorkspace: () => openJourney("internal-workspace"),
    onOpenQueue: () => openJourney("review-internal"),
  };
  const returnToProducts = exitSharedJourneyToProducts || (() => setActiveJourney(""));

  if (resolvedActiveJourney === "review-internal") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <ReviewWorkbench
          records={operatingRecords}
          allRecords={operatingRecords}
          onBack={returnToProducts}
          onOpenJourney={(record) => { setActiveTransactionId(record.id); openJourney(record.journeyKey); }}
          sessionName={activeSessionName}
          sessionRoleLabel={resolveRoleLabel(sessionRole)}
          onNavigateHome={returnToProducts}
          onNavigateProducts={returnToProducts}
          onOpenWorkspace={() => openJourney("internal-workspace")}
          onOpenQueue={() => openJourney("review-internal")}
          onUpdateRecord={updateOperatingRecord}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "internal-workspace") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <StaffWorkspacePortal
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          sessionProfile={activeSessionProfile}
          onSelectSessionRole={onSelectRole}
          onGoHome={returnToProducts}
          onExit={onLogout || returnToProducts}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "property-internal") {
    return buildShell(
      "property-internal",
      (activeRecord, onOperatingSignal) => (
        <PropertyPrototype
          embedded
          entryMode="internal"
          productVariant="property-safe"
          sessionName={activeSessionName}
          onExit={returnToProducts}
          operatingRecord={activeRecord}
          onOperatingSignal={onOperatingSignal}
          onSelectRole={onSelectRole}
          {...internalMenuHandlers}
        />
      ),
    );
  }

  if (resolvedActiveJourney === "cargo-single-internal") {
    return buildShell(
      "cargo-single-internal",
      (activeRecord, onOperatingSignal) => (
        <CargoInternalFlow
          sessionName={activeSessionName}
          onExit={returnToProducts}
          operatingRecord={activeRecord}
          onOperatingSignal={onOperatingSignal}
          onSelectRole={onSelectRole}
          {...internalMenuHandlers}
        />
      ),
    );
  }

  if (resolvedActiveJourney === "property-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <PropertyPrototype
          embedded
          entryMode="external"
          productVariant="property-safe"
          sessionName={activeSessionName}
          sessionProfile={isAuthenticatedCustomerSession ? activeSessionProfile : null}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          sessionRole={sessionRole}
          onOpenPolicies={() => openJourney("self-care-portal")}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "property-all-risk-internal") {
    return buildShell(
      "property-all-risk-internal",
      (activeRecord, onOperatingSignal) => (
        <PropertyPrototype
          embedded
          entryMode="internal"
          productVariant="property-all-risk"
          sessionName={activeSessionName}
          onExit={returnToProducts}
          operatingRecord={activeRecord}
          onOperatingSignal={onOperatingSignal}
          onSelectRole={onSelectRole}
          {...internalMenuHandlers}
        />
      ),
    );
  }

  if (resolvedActiveJourney === "property-all-risk-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <PropertyPrototype
          embedded
          entryMode="external"
          productVariant="property-all-risk"
          sessionName={activeSessionName}
          sessionProfile={isAuthenticatedCustomerSession ? activeSessionProfile : null}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          sessionRole={sessionRole}
          onOpenPolicies={() => openJourney("self-care-portal")}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "life-guard-internal") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <LifeGuardInternalPrototype
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "trip-guard-internal") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <TripGuardInternalPrototype
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "edu-protect-internal") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <EduProtectInternalPrototype
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "travel-safe-internal") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <TravelSafeInternalPrototype
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "life-guard-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <LifeGuardInternalPrototype
          entryMode="external"
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "trip-guard-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <TripGuardInternalPrototype
          entryMode="external"
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "edu-protect-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <EduProtectInternalPrototype
          entryMode="external"
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "travel-safe-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <TravelSafeInternalPrototype
          entryMode="external"
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          onGuestLogin={() => {}}
          onOpenJourney={openJourney}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "motor-internal") {
    return buildShell(
      "motor-internal",
      (activeRecord, onOperatingSignal) => (
        <MotorInternalPrototype
          sessionName={activeSessionName}
          onExit={returnToProducts}
          operatingRecord={activeRecord}
          onOperatingSignal={onOperatingSignal}
          {...internalMenuHandlers}
        />
      ),
    );
  }

  if (resolvedActiveJourney === "motor-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <MotorLatestExact
          entryMode="external"
          sessionName={activeSessionName}
          sessionProfile={isAuthenticatedCustomerSession ? activeSessionProfile : null}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          sessionRole={sessionRole}
          accountMenuItems={externalAccountMenuItems}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "car-tlo-internal") {
    return buildShell(
      "car-tlo-internal",
      (activeRecord, onOperatingSignal) => (
        <CarTloInternalPrototype
          sessionName={activeSessionName}
          onExit={returnToProducts}
          operatingRecord={activeRecord}
          onOperatingSignal={onOperatingSignal}
          {...internalMenuHandlers}
        />
      ),
    );
  }

  if (resolvedActiveJourney === "car-comp-internal") {
    return buildShell(
      "car-comp-internal",
      (activeRecord, onOperatingSignal) => (
        <CarCompInternalPrototype
          sessionName={activeSessionName}
          onExit={returnToProducts}
          operatingRecord={activeRecord}
          onOperatingSignal={onOperatingSignal}
          {...internalMenuHandlers}
        />
      ),
    );
  }

  if (resolvedActiveJourney === "car-tlo-external") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <MotorLatestExact
          entryMode="external"
          initialFlow="carTlo"
          sessionName={activeSessionName}
          sessionProfile={isAuthenticatedCustomerSession ? activeSessionProfile : null}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          sessionRole={sessionRole}
          accountMenuItems={externalAccountMenuItems}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "mobil-comp") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <MotorLatestExact
          entryMode="external"
          initialFlow="carComp"
          sessionName={activeSessionName}
          sessionProfile={isAuthenticatedCustomerSession ? activeSessionProfile : null}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
          sessionRole={sessionRole}
          accountMenuItems={externalAccountMenuItems}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "self-care-portal" || resolvedActiveJourney === "self-care-lookup") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <SelfCarePortalBridge
          sessionRole={sessionRole}
          sessionName={activeSessionName}
          sessionRoleLabel={resolveRoleLabel(sessionRole)}
          onGoHome={returnToProducts}
          onExit={returnToProducts}
          onSelectRole={onSelectRole}
        />
      </Suspense>
    );
  }

  if (resolvedActiveJourney === "brd-property-safe") {
    return (
      <Suspense fallback={<JourneyFallback />}>
        <PropertySafeBrdPage onBack={returnToProducts} />
      </Suspense>
    );
  }

  return fallback;
}
