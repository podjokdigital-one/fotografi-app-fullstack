import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Camera, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await axios.get(`${API}/packages`);
      setPackages(response.data);
    } catch (error) {
      console.error("Error fetching packages:", error);
      toast.error("Gagal memuat paket fotografi");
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

  const handleSelectPackage = (packageId) => {
    navigate(`/booking/${packageId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="hero-section py-20 px-4 relative">
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <div className="flex justify-center mb-6">
            <Camera className="w-16 h-16 text-white" strokeWidth={1.5} />
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6" data-testid="hero-title">
            Jasa Fotografi Profesional
          </h1>
          <p className="text-lg text-white/90 max-w-2xl mx-auto mb-8">
            Abadikan momen berharga Anda dengan sentuhan profesional. 
            Pilih paket yang sesuai dengan kebutuhan dan budget Anda.
          </p>
        </div>
      </section>

      {/* Packages Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-4" data-testid="packages-title">
              Pilihan Paket Layanan
            </h2>
            <p className="text-base text-gray-600 max-w-2xl mx-auto">
              Kami menyediakan berbagai pilihan paket fotografi untuk memenuhi kebutuhan Anda
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {packages.map((pkg, index) => (
              <Card 
                key={pkg.id} 
                className="package-card flex flex-col" 
                data-testid={`package-card-${index}`}
              >
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant="secondary" className="text-xs">
                      Paket {index + 1}
                    </Badge>
                  </div>
                  <CardTitle className="text-2xl" data-testid={`package-name-${index}`}>
                    {pkg.name}
                  </CardTitle>
                  <CardDescription data-testid={`package-description-${index}`}>
                    {pkg.description}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="flex-grow">
                  <div className="mb-6">
                    <div className="text-3xl font-bold text-purple-600" data-testid={`package-price-${index}`}>
                      {formatPrice(pkg.price)}
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-700 mb-2">Fitur termasuk:</p>
                    {pkg.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-600">{feature}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
                
                <CardFooter>
                  <Button 
                    className="w-full btn-primary" 
                    onClick={() => handleSelectPackage(pkg.id)}
                    data-testid={`select-package-btn-${index}`}
                  >
                    Pilih Paket
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-sm">
            © 2025 Jasa Fotografi Profesional. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;