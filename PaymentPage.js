import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { ArrowLeft, CreditCard, Copy, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PaymentPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchBookingAndPayment();
  }, [bookingId]);

  const fetchBookingAndPayment = async () => {
    try {
      const bookingResponse = await axios.get(`${API}/bookings/${bookingId}`);
      setBooking(bookingResponse.data);
      
      const paymentResponse = await axios.get(`${API}/payments/booking/${bookingId}`);
      setPayment(paymentResponse.data);
      
      // If already paid, redirect to success page
      if (paymentResponse.data.status === 'completed') {
        navigate(`/success/${bookingId}`);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Gagal memuat data pembayaran");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(price);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Nomor VA berhasil disalin");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulatePayment = async () => {
    setProcessing(true);
    
    try {
      // Simulate payment processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const response = await axios.post(`${API}/payments/simulate`, {
        payment_id: payment.id,
        success: true
      });
      
      toast.success("Pembayaran berhasil!");
      navigate(`/success/${bookingId}`);
    } catch (error) {
      console.error("Error simulating payment:", error);
      toast.error("Gagal memproses pembayaran");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate("/")}
          data-testid="back-to-home-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kembali ke Beranda
        </Button>

        <div className="space-y-6">
          {/* Payment Instructions */}
          <Card data-testid="payment-card">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <CreditCard className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <CardTitle>Menunggu Pembayaran</CardTitle>
                  <CardDescription>Selesaikan pembayaran untuk mengkonfirmasi booking Anda</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Order Summary */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h3 className="font-semibold text-gray-700">Ringkasan Pesanan</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Paket:</span>
                    <span className="font-medium" data-testid="payment-package-name">{booking.package_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Nama:</span>
                    <span className="font-medium" data-testid="payment-customer-name">{booking.customer_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Email:</span>
                    <span className="font-medium" data-testid="payment-email">{booking.email}</span>
                  </div>
                  <div className="pt-3 border-t flex justify-between">
                    <span className="font-semibold">Total:</span>
                    <span className="text-xl font-bold text-purple-600" data-testid="payment-amount">
                      {formatPrice(payment.amount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Virtual Account */}
              <div className="payment-card rounded-xl p-6 text-white">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm opacity-90">Bank BCA</span>
                    <span className="text-xs opacity-75">{payment.payment_method}</span>
                  </div>
                  
                  <div>
                    <p className="text-xs opacity-75 mb-2">Nomor Virtual Account</p>
                    <div className="flex items-center justify-between bg-white/10 rounded-lg p-3 backdrop-blur-sm">
                      <span className="text-2xl font-mono font-bold tracking-wider" data-testid="virtual-account-number">
                        {payment.virtual_account}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-white hover:bg-white/20"
                        onClick={() => copyToClipboard(payment.virtual_account)}
                        data-testid="copy-va-button"
                      >
                        {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <Alert>
                <AlertDescription>
                  <div className="space-y-2 text-sm">
                    <p className="font-semibold text-gray-700">Cara Pembayaran:</p>
                    <ol className="list-decimal list-inside space-y-1 text-gray-600">
                      <li>Salin nomor Virtual Account di atas</li>
                      <li>Buka aplikasi BCA Mobile atau m-BCA</li>
                      <li>Pilih menu Transfer → BCA Virtual Account</li>
                      <li>Masukkan nomor Virtual Account</li>
                      <li>Masukkan jumlah pembayaran: {formatPrice(payment.amount)}</li>
                      <li>Konfirmasi dan selesaikan pembayaran</li>
                    </ol>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Simulation Note */}
              <Alert className="bg-yellow-50 border-yellow-200">
                <AlertDescription className="text-sm text-yellow-800">
                  <strong>Mode Simulasi:</strong> Ini adalah simulasi pembayaran. 
                  Klik tombol di bawah untuk mensimulasikan pembayaran berhasil.
                </AlertDescription>
              </Alert>

              {/* Simulate Payment Button */}
              <Button 
                className="w-full btn-primary" 
                onClick={handleSimulatePayment}
                disabled={processing}
                data-testid="simulate-payment-btn"
              >
                {processing ? (
                  <>
                    <div className="spinner w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    Memproses Pembayaran...
                  </>
                ) : (
                  "Simulasi Pembayaran Berhasil"
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;