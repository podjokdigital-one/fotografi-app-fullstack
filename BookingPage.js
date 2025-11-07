import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { ArrowLeft, User, Phone, Mail, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BookingPage = () => {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const [packageData, setPackageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    customer_name: "",
    phone: "",
    email: "",
    address: ""
  });

  useEffect(() => {
    fetchPackage();
  }, [packageId]);

  const fetchPackage = async () => {
    try {
      const response = await axios.get(`${API}/packages/${packageId}`);
      setPackageData(response.data);
    } catch (error) {
      console.error("Error fetching package:", error);
      toast.error("Gagal memuat paket");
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

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.customer_name || !formData.phone || !formData.email || !formData.address) {
      toast.error("Harap lengkapi semua field");
      return;
    }

    setSubmitting(true);
    
    try {
      const bookingData = {
        ...formData,
        package_id: packageId
      };
      
      const response = await axios.post(`${API}/bookings`, bookingData);
      toast.success("Pendaftaran berhasil!");
      
      // Create payment
      const paymentResponse = await axios.post(`${API}/payments`, {
        booking_id: response.data.id
      });
      
      navigate(`/payment/${response.data.id}`);
    } catch (error) {
      console.error("Error creating booking:", error);
      toast.error(error.response?.data?.detail || "Gagal membuat pendaftaran");
    } finally {
      setSubmitting(false);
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
      <div className="max-w-4xl mx-auto">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate("/")}
          data-testid="back-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kembali
        </Button>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Package Summary */}
          <Card data-testid="package-summary-card">
            <CardHeader>
              <CardTitle>Paket Terpilih</CardTitle>
              <CardDescription>Detail paket fotografi Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold text-purple-600" data-testid="selected-package-name">
                    {packageData.name}
                  </h3>
                  <p className="text-gray-600 mt-2" data-testid="selected-package-description">
                    {packageData.description}
                  </p>
                </div>
                
                <div className="pt-4 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Harga:</span>
                    <span className="text-3xl font-bold text-purple-600" data-testid="selected-package-price">
                      {formatPrice(packageData.price)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Fitur termasuk:</p>
                  <ul className="space-y-2">
                    {packageData.features.map((feature, idx) => (
                      <li key={idx} className="text-sm text-gray-600 flex items-start">
                        <span className="mr-2">•</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Booking Form */}
          <Card data-testid="booking-form-card">
            <CardHeader>
              <CardTitle>Form Pendaftaran</CardTitle>
              <CardDescription>Lengkapi data diri Anda</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="customer_name">Nama Lengkap *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <Input
                      id="customer_name"
                      name="customer_name"
                      type="text"
                      placeholder="Masukkan nama lengkap"
                      className="pl-10 form-input"
                      value={formData.customer_name}
                      onChange={handleChange}
                      required
                      data-testid="input-customer-name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Nomor Telepon *</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="Contoh: 081234567890"
                      className="pl-10 form-input"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="contoh@email.com"
                      className="pl-10 form-input"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      data-testid="input-email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Alamat Lengkap *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <Textarea
                      id="address"
                      name="address"
                      placeholder="Masukkan alamat lengkap"
                      className="pl-10 form-input min-h-[100px]"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      data-testid="input-address"
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full btn-primary" 
                  disabled={submitting}
                  data-testid="submit-booking-btn"
                >
                  {submitting ? (
                    <>
                      <div className="spinner w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                      Memproses...
                    </>
                  ) : (
                    "Lanjut ke Pembayaran"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default BookingPage;