import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Calendar, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SuccessPage = () => { // Nama komponen diubah
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookingAndPayment();
  }, [bookingId]);

  const fetchBookingAndPayment = async () => {
    try {
      const bookingResponse = await axios.get(`${API}/bookings/${bookingId}`);
      setBooking(bookingResponse.data);
      
      const paymentResponse = await axios.get(`${API}/payments/booking/${bookingId}`);
      setPayment(paymentResponse.data);
      
      // VALIDASI: Jika status bukan 'completed', arahkan kembali ke halaman pembayaran.
      if (paymentResponse.data.status !== 'completed') {
        toast.warning("Pembayaran belum terkonfirmasi. Silakan selesaikan pembayaran.");
        navigate(`/payment/${bookingId}`);
        return;
      }

    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Gagal memuat data konfirmasi booking");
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // Fallback jika data tidak ada, walau seharusnya dicegah oleh fetch logic
  if (!booking || !payment) {
      return <div className="min-h-screen py-12 px-4 text-center">Data booking tidak ditemukan.</div>;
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
          {/* Success Card */}
          <Card data-testid="success-card">
            <CardHeader className="text-center">
              <div className="flex flex-col items-center gap-3">
                <CheckCircle2 className="w-16 h-16 text-green-600" />
                <CardTitle className="text-3xl text-green-700">Pembayaran Berhasil Dikonfirmasi!</CardTitle>
                <CardDescription>
                    Booking Anda untuk paket **{booking.package_name}** telah berhasil dikonfirmasi.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">

              {/* Confirmation Details Alert */}
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-800">Booking Terkonfirmasi!</AlertTitle>
                <AlertDescription className="text-sm text-green-700">
                  Kami telah mengirimkan detail konfirmasi lengkap ke email Anda: **{booking.email}**.
                  Tim kami akan segera menghubungi Anda.
                </AlertDescription>
              </Alert>

              {/* Booking Summary */}
              <div className="bg-gray-50 rounded-lg p-6 space-y-4">
                <h3 className="font-bold text-gray-800 border-b pb-2 mb-3 flex items-center gap-2">
                    <Users className="w-5 h-5"/> Ringkasan Booking
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-base">
                    <span className="text-gray-600">ID Booking:</span>
                    <span className="font-medium" data-testid="success-booking-id">{booking.id}</span>
                  </div>
                  <div className="flex justify-between text-base">
                    <span className="text-gray-600">Paket:</span>
                    <span className="font-medium" data-testid="success-package-name">{booking.package_name}</span>
                  </div>
                  <div className="flex justify-between text-base">
                    <span className="text-gray-600">Nama Pelanggan:</span>
                    <span className="font-medium" data-testid="success-customer-name">{booking.customer_name}</span>
                  </div>
                  <div className="flex justify-between text-base">
                    <span className="text-gray-600">Total Dibayar:</span>
                    <span className="text-xl font-bold text-green-600" data-testid="success-amount">
                      {formatPrice(payment.amount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm pt-3 border-t">
                    <span className="text-gray-600 flex items-center gap-1"><Calendar className="w-4 h-4"/> Tanggal Pembayaran:</span>
                    <span className="font-medium">{new Date(payment.paid_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SuccessPage; // Export diubah