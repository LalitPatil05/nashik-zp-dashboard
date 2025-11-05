'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Users, 
  TrendingUp, 
  Droplet, 
  Heart, 
  Home, 
  CheckCircle,
  Activity,
  Award,
  MapPin,
  ArrowRight,
  BarChart3,
  Shield,
  Target
} from 'lucide-react';

export default function PublicDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    fetchPublicStats();
    
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchPublicStats = async () => {
    try {
      const response = await fetch('/api/dashboard?type=overview');
      const result = await response.json();
      if (result.success) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-IN').format(num || 0);
  };

  const formatCurrency = (num) => {
    const crores = (num || 0) / 10000000;
    return `₹${crores.toFixed(2)} Cr`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Navbar */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled 
            ? 'bg-white/90 backdrop-blur-lg shadow-lg' 
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <motion.div 
              className="flex items-center gap-3"
              whileHover={{ scale: 1.05 }}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Nashik Zilla Parishad
                </h1>
                <p className="text-xs text-gray-600">Government of Maharashtra</p>
              </div>
            </motion.div>

            <div className="hidden md:flex items-center gap-8">
              <a href="#overview" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                Overview
              </a>
              <a href="#programs" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                Programs
              </a>
              <a href="#about" className="text-gray-700 hover:text-blue-600 transition-colors font-medium">
                About
              </a>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/login')}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all"
              >
                Login
              </motion.button>
            </div>

            <button
              onClick={() => router.push('/login')}
              className="md:hidden px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold text-sm"
            >
              Login
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-block mb-6"
            >
              <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                📊 Real-time Government Dashboard
              </span>
            </motion.div>
            
            <h2 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Digital Governance
              </span>
              <br />
              <span className="text-gray-800">for Nashik District</span>
            </h2>
            
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-10 leading-relaxed">
              Transparent monitoring of farmer subsidies, water quality initiatives, 
              Jal Jeevan Mission, and social welfare programs serving over 61 lakh citizens
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => document.getElementById('overview').scrollIntoView({ behavior: 'smooth' })}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-xl hover:shadow-2xl transition-all flex items-center gap-2"
              >
                View Public Data
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/login')}
                className="px-8 py-4 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
              >
                <BarChart3 className="w-5 h-5" />
                Access Dashboard
              </motion.button>
            </div>
          </motion.div>

          {/* Stats Grid */}
          <div id="overview" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {loading ? (
              Array(4).fill(0).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl p-6 shadow-lg animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))
            ) : (
              <>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 shadow-xl text-white"
                >
                  <div className="flex items-center justify-between mb-4">
                    <Users className="w-10 h-10 opacity-80" />
                    <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                      Active
                    </div>
                  </div>
                  <h3 className="text-3xl font-bold mb-1">{formatNumber(stats?.farmers?.total || 12847)}</h3>
                  <p className="text-blue-100 text-sm">Registered Farmers</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 shadow-xl text-white"
                >
                  <div className="flex items-center justify-between mb-4">
                    <TrendingUp className="w-10 h-10 opacity-80" />
                    <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                      Disbursed
                    </div>
                  </div>
                  <h3 className="text-3xl font-bold mb-1">{formatCurrency(stats?.farmers?.fundDisbursed || 458700000)}</h3>
                  <p className="text-green-100 text-sm">Subsidy Released</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 shadow-xl text-white"
                >
                  <div className="flex items-center justify-between mb-4">
                    <Droplet className="w-10 h-10 opacity-80" />
                    <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                      JJM
                    </div>
                  </div>
                  <h3 className="text-3xl font-bold mb-1">{formatNumber(stats?.jjm?.total || 3456)}</h3>
                  <p className="text-purple-100 text-sm">Water Schemes Active</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-2xl p-6 shadow-xl text-white"
                >
                  <div className="flex items-center justify-between mb-4">
                    <Home className="w-10 h-10 opacity-80" />
                    <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-semibold">
                      Connected
                    </div>
                  </div>
                  <h3 className="text-3xl font-bold mb-1">{formatNumber(stats?.jjm?.houseConnections || 245789)}</h3>
                  <p className="text-pink-100 text-sm">House Connections</p>
                </motion.div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Programs Section */}
      <section id="programs" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Active Programs
              </span>
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Comprehensive initiatives serving the citizens of Nashik District
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Users,
                title: 'Agriculture & Farmer Welfare',
                description: 'SCP, TSP, and OTSP subsidy schemes supporting farmers with financial assistance and resources',
                color: 'from-blue-500 to-blue-600',
                stats: '12,847+ Beneficiaries'
              },
              {
                icon: Droplet,
                title: 'Jal Jeevan Mission',
                description: 'Providing clean drinking water through tap connections to every household in rural areas',
                color: 'from-cyan-500 to-cyan-600',
                stats: '2.45 Lakh+ Connections'
              },
              {
                icon: Activity,
                title: 'Water Quality Monitoring',
                description: 'Regular testing of water sources ensuring safe drinking water standards across all villages',
                color: 'from-purple-500 to-purple-600',
                stats: '3,456+ Test Points'
              },
              {
                icon: Heart,
                title: 'Social Welfare Department',
                description: 'Financial aid and support programs for senior citizens, women, and marginalized communities',
                color: 'from-pink-500 to-pink-600',
                stats: '8,900+ Recipients'
              },
              {
                icon: Award,
                title: 'Digital Governance',
                description: 'Transparent online tracking and monitoring of all government schemes and fund disbursement',
                color: 'from-green-500 to-green-600',
                stats: '100% Transparency'
              },
              {
                icon: Target,
                title: 'Performance Analytics',
                description: 'Real-time dashboards and reports tracking scheme implementation and progress across talukas',
                color: 'from-orange-500 to-orange-600',
                stats: '15 Talukas Covered'
              }
            ].map((program, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all border border-gray-100"
              >
                <div className={`w-14 h-14 bg-gradient-to-br ${program.color} rounded-xl flex items-center justify-center mb-6 shadow-lg`}>
                  <program.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-3">{program.title}</h3>
                <p className="text-gray-600 mb-4 leading-relaxed">{program.description}</p>
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
                  <CheckCircle className="w-4 h-4" />
                  {program.stats}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  About the Dashboard
                </span>
              </h2>
              <p className="text-gray-700 text-lg mb-6 leading-relaxed">
                The Nashik Zilla Parishad Digital Dashboard is a comprehensive platform for transparent 
                governance, providing real-time monitoring of various government initiatives across the district.
              </p>
              <p className="text-gray-600 mb-8 leading-relaxed">
                This system tracks farmer subsidies, water quality schemes, Jal Jeevan Mission projects, 
                and social welfare programs, ensuring accountability and efficient implementation of 
                government schemes for over 61 lakh citizens of Nashik district.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => router.push('/login')}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  Access Full Dashboard
                  <ArrowRight className="w-5 h-5" />
                </motion.button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="grid grid-cols-2 gap-6"
            >
              {[
                { icon: MapPin, label: '15 Talukas', sublabel: 'Coverage' },
                { icon: Users, label: '61+ Lakh', sublabel: 'Population' },
                { icon: CheckCircle, label: '98%', sublabel: 'Success Rate' },
                { icon: Activity, label: '24/7', sublabel: 'Monitoring' }
              ].map((item, index) => (
                <motion.div
                  key={index}
                  whileHover={{ scale: 1.05 }}
                  className="bg-white rounded-2xl p-6 shadow-lg text-center"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <item.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-1">{item.label}</h3>
                  <p className="text-gray-600 text-sm">{item.sublabel}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold">Nashik ZP</h3>
              </div>
              <p className="text-gray-400 text-sm">
                Digital governance platform for transparent and efficient administration
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><a href="#overview" className="hover:text-white transition-colors">Overview</a></li>
                <li><a href="#programs" className="hover:text-white transition-colors">Programs</a></li>
                <li><a href="#about" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="/login" className="hover:text-white transition-colors">Login</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>Nashik Zilla Parishad</li>
                <li>Maharashtra, India</li>
                <li>Phone: +91-253-XXXXXXX</li>
                <li>Email: info@nashikzp.gov.in</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400 text-sm">
            <p>© 2024 Nashik Zilla Parishad. All rights reserved. | Government of Maharashtra</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
