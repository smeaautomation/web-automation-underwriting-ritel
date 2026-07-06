export function createMultiVehiclePolicyForm() {
  return {
    insuredName: "",
    customerType: "Pribadi",
    phone: "",
    email: "",
    idNumber: "",
    address: "",
    coverageStartDate: "",
    coverageEndDate: "",
    selectedCustomerCif: "",
    quoted: false,
    dataConfirmed: false,
    consentApproved: false,
    promoCode: "",
    paymentMethod: "",
    paymentStatus: "",
    notice: "",
  };
}
