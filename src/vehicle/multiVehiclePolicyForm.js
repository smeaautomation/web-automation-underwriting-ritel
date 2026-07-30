export function createMultiVehiclePolicyForm() {
  return {
    insuredName: "",
    // Samakan dengan ESPPA: "Tipe Nasabah" TIDAK terisi otomatis — nasabah harus memilih
    // sendiri. Bug auto-pilih "Pribadi" yang sama sudah diperbaiki di MotorLatestExact.tsx.
    customerType: "",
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
