'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, CheckCircle, XCircle, AlertCircle, Database, FileJson, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

const datasets = [
  { name: 'Krushi - ZP Nashik - SCP', label: 'SCP Subsidies', category: 'Agriculture' },
  { name: 'Krushi - ZP Nashik - TSPs', label: 'TSP Subsidies', category: 'Agriculture' },
  { name: 'Krushi - ZP Nashik - OTSP', label: 'OTSP Subsidies', category: 'Agriculture' },
  { name: 'Pani Gunvatta - Nashik Zilla Parishad - JJM', label: 'JJM Schemes', category: 'Water Quality' },
  { name: 'Pani Gunvatta - Nashik Zilla Parishad - TCL', label: 'TCL Reports', category: 'Water Quality' },
  { name: 'Pani Gunvatta - Nashik Zilla Parishad - water supply', label: 'Water Supply', category: 'Water Quality' },
  { name: 'Samaj Kalyan Department  - Nashik Zilla Parishad - 1', label: 'Housing Scheme', category: 'Social Welfare' },
  { name: 'Samaj Kalyan Department  - Nashik Zilla Parishad - 2', label: 'Welfare Programs', category: 'Social Welfare' },
];

export default function ImportPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [availableDatasets, setAvailableDatasets] = useState([]);
  const [importResults, setImportResults] = useState([]);
  const [currentImporting, setCurrentImporting] = useState(null);

  useEffect(() => {
    fetchAvailableDatasets();
  }, []);

  const fetchAvailableDatasets = async () => {
    try {
      const response = await fetch('/api/import-json');
      const data = await response.json();
      if (data.success) {
        setAvailableDatasets(data.datasets);
      }
    } catch (error) {
      console.error('Error fetching datasets:', error);
    }
  };

  if (session?.user?.role !== 'admin') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <XCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Access Denied
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              You do not have permission to access this page.
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleImportAll = async () => {
    if (!confirm('This will import all JSON files and replace existing data. Continue?')) {
      return;
    }

    setLoading(true);
    setImportResults([]);

    for (const dataset of datasets) {
      if (availableDatasets.includes(dataset.name)) {
        await handleImportSingle(dataset.name, false);
      }
    }

    setLoading(false);
    toast.success('All imports completed!');
  };

  const handleImportSingle = async (datasetName, showToast = true) => {
    setCurrentImporting(datasetName);
    
    const result = {
      dataset: datasetName,
      status: 'loading',
      count: 0,
      totalRecords: 0,
      errorCount: 0,
      errors: [],
      timestamp: new Date().toISOString(),
    };

    setImportResults(prev => [...prev, result]);

    try {
      const response = await fetch('/api/import-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataset: datasetName }),
      });

      const data = await response.json();

      if (data.success) {
        result.status = data.errorCount > 0 ? 'partial' : 'success';
        result.count = data.count;
        result.totalRecords = data.totalRecords;
        result.errorCount = data.errorCount || 0;
        result.errors = data.errors || [];
        result.message = data.message;
        
        if (showToast) {
          if (data.errorCount > 0) {
            toast.error(`Imported ${data.count}/${data.totalRecords} records. ${data.errorCount} errors found.`);
          } else {
            toast.success(`Successfully imported ${data.count} records`);
          }
        }
      } else {
        result.status = 'error';
        result.errors = [{ 
          line: data.line || 0, 
          message: data.details || data.error || 'Import failed' 
        }];
        
        if (showToast) {
          toast.error(data.error || 'Import failed');
        }
      }
    } catch (error) {
      result.status = 'error';
      result.errors = [{ line: 0, message: error.message }];
      
      if (showToast) {
        toast.error('Error importing data');
      }
    }

    setImportResults(prev => 
      prev.map(r => r.dataset === datasetName ? result : r)
    );
    setCurrentImporting(null);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'partial':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'loading':
        return <Loader className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <FileJson className="w-5 h-5 text-gray-400" />;
    }
  };

  const groupedDatasets = datasets.reduce((acc, dataset) => {
    if (!acc[dataset.category]) {
      acc[dataset.category] = [];
    }
    acc[dataset.category].push(dataset);
    return acc;
  }, {});

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Import JSON Data
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Import data from JSON files into MongoDB database
            </p>
          </div>
          <button
            onClick={handleImportAll}
            disabled={loading || availableDatasets.length === 0}
            className="flex items-center gap-2 px-6 py-3 text-white bg-brand-500 rounded-lg hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Import All Datasets
              </>
            )}
          </button>
        </div>

        {/* Instructions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-blue-50 border border-blue-200 rounded-xl dark:bg-blue-900/20 dark:border-blue-800"
        >
          <div className="flex gap-3">
            <AlertCircle className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
                Import Instructions
              </h3>
              <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
                <li>• This will import all JSON files from the <code className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900 rounded">/json</code> folder</li>
                <li>• Existing data for each dataset will be <strong>replaced</strong></li>
                <li>• Import errors will show the line number and details</li>
                <li>• Large datasets (like JJM with 44,000+ records) may take a few minutes</li>
                <li>• Only administrators can perform imports</li>
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Available Datasets */}
        <div className="space-y-6">
          {Object.entries(groupedDatasets).map(([category, categoryDatasets]) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
            >
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                {category}
              </h2>
              <div className="space-y-3">
                {categoryDatasets.map((dataset) => {
                  const isAvailable = availableDatasets.includes(dataset.name);
                  const result = importResults.find(r => r.dataset === dataset.name);
                  const isImporting = currentImporting === dataset.name;

                  return (
                    <div
                      key={dataset.name}
                      className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg dark:bg-gray-800 dark:border-gray-700"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex items-center justify-center w-10 h-10 bg-white border border-gray-200 rounded-lg dark:bg-gray-900 dark:border-gray-700">
                          {result ? getStatusIcon(result.status) : <Database className="w-5 h-5 text-gray-400" />}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {dataset.label}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {dataset.name}.json
                          </p>
                          {result && (
                            <div className="mt-2 space-y-2">
                              {result.status === 'success' && (
                                <p className="text-sm text-green-600 dark:text-green-400">
                                  ✓ Successfully imported {result.count.toLocaleString()} of {result.totalRecords.toLocaleString()} records
                                </p>
                              )}
                              {result.status === 'partial' && (
                                <div className="space-y-1">
                                  <p className="text-sm text-yellow-600 dark:text-yellow-400">
                                    ⚠ Imported {result.count.toLocaleString()} of {result.totalRecords.toLocaleString()} records
                                  </p>
                                  <p className="text-sm text-yellow-600 dark:text-yellow-400">
                                    {result.errorCount} error{result.errorCount !== 1 ? 's' : ''} found
                                  </p>
                                  {result.errors.slice(0, 3).map((error, idx) => (
                                    <p key={idx} className="text-xs text-red-600 dark:text-red-400 pl-4">
                                      {error.line > 0 ? `Line ${error.line}: ` : ''}
                                      {error.record > 0 ? `Record #${error.record}: ` : ''}
                                      {error.message}
                                    </p>
                                  ))}
                                  {result.errors.length > 3 && (
                                    <button
                                      onClick={() => {
                                        const errorDetails = result.errors
                                          .map(e => `${e.line > 0 ? `Line ${e.line}` : e.record > 0 ? `Record ${e.record}` : 'Error'}: ${e.message}`)
                                          .join('\n');
                                        alert(`All Errors:\n\n${errorDetails}`);
                                      }}
                                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline pl-4"
                                    >
                                      View all {result.errors.length} errors
                                    </button>
                                  )}
                                </div>
                              )}
                              {result.status === 'error' && result.errors.length > 0 && (
                                <div className="space-y-1">
                                  {result.errors.map((error, idx) => (
                                    <p key={idx} className="text-sm text-red-600 dark:text-red-400">
                                      ✗ {error.line > 0 ? `Line ${error.line}: ` : ''}{error.message}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleImportSingle(dataset.name, true)}
                        disabled={!isAvailable || loading}
                        className="px-4 py-2 text-sm font-medium text-white bg-brand-500 rounded-lg hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isImporting ? (
                          <Loader className="w-4 h-4 animate-spin" />
                        ) : (
                          'Import'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Import Summary */}
        {importResults.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 bg-white border border-gray-200 rounded-xl dark:bg-gray-900 dark:border-gray-700"
          >
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Import Summary
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg dark:bg-green-900/20 dark:border-green-800">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-medium text-green-900 dark:text-green-100">
                    Successful
                  </span>
                </div>
                <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                  {importResults.filter(r => r.status === 'success').length}
                </p>
                <p className="text-sm text-green-700 dark:text-green-300">
                  {importResults
                    .filter(r => r.status === 'success')
                    .reduce((sum, r) => sum + r.count, 0)
                    .toLocaleString()}{' '}
                  records
                </p>
              </div>

              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg dark:bg-yellow-900/20 dark:border-yellow-800">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                  <span className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                    With Errors
                  </span>
                </div>
                <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                  {importResults.filter(r => r.status === 'partial').length}
                </p>
                <p className="text-sm text-yellow-700 dark:text-yellow-300">
                  {importResults
                    .filter(r => r.status === 'partial')
                    .reduce((sum, r) => sum + r.errorCount, 0)
                    .toLocaleString()}{' '}
                  errors
                </p>
              </div>

              <div className="p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/20 dark:border-red-800">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span className="text-sm font-medium text-red-900 dark:text-red-100">
                    Failed
                  </span>
                </div>
                <p className="text-2xl font-bold text-red-900 dark:text-red-100">
                  {importResults.filter(r => r.status === 'error').length}
                </p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg dark:bg-gray-800 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-2">
                  <Database className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Total Processed
                  </span>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {importResults.length}
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  {importResults
                    .reduce((sum, r) => sum + r.count, 0)
                    .toLocaleString()}{' '}
                  records
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
