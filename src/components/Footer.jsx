import {
  Mail,
  MapPin,
  Phone,
} from "lucide-react";

export const Footer = () => {
  return (
    <footer className="bg-black border-t border-zinc-800 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-black uppercase mb-4 text-red-500">
              BodyForge
            </h3>
            <p className="text-gray-400 text-sm">
              Your journey to strength starts here. Transform your body,
              transform your life.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-black uppercase mb-4 text-red-500">
              Quick Links
            </h3>
            <div className="space-y-2">
              {["Home", "Classes", "Trainers", "Memberships"].map((link) => (
                <a
                  key={link}
                  href={`#${link.toLowerCase()}`}
                  className="block text-gray-400 text-sm hover:text-red-500 transition-colors"
                >
                  {link}
                </a>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-lg font-black uppercase mb-4 text-red-500">
              Contact Info
            </h3>
            <div className="space-y-2 text-gray-400 text-sm">
              <p className="flex items-center">
                <MapPin className="w-4 h-4 mr-2" />
                Nkhalango, Near Vito
              </p>
              <p className="flex items-center">
                <Phone className="w-4 h-4 mr-2" />
                (265) 888-414-728
              </p>
              <p className="flex items-center">
                <Mail className="w-4 h-4 mr-2" />
                rastakadema@gmail.com
              </p>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-black uppercase mb-4 text-red-500">
              Hours
            </h3>
            <div className="space-y-1 text-gray-400 text-sm">
              <p>Monday - Friday: 5am - 11pm</p>
              <p>Saturday: 6am - 10pm</p>
              <p>Sunday: 7am - 9pm</p>
            </div>
          </div>
        </div>
        <div className="border-t border-zinc-800 pt-6 text-center">
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} BodyForge. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
