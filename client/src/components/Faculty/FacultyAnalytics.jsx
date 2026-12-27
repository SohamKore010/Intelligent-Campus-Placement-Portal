import { simulatedCount } from "../Portal/recordLabels.js";
import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import Cookies from "js-cookie";
import { PlacementTrend, Rankings, Trend } from "../Portal/Charts";
import { Download, Filter, RefreshCw, RotateCcw } from "lucide-react";
import CustomSelect from "../Global/CustomSelect";

const API_BASE_URL = `${import.meta.env.VITE_SERVER_API_URL}/faculty`;

// Reusable component for summary cards
const SummaryCard = ({ title, value, description }) => (
  <motion.div
    whileHover={{ scale: 1.05 }}
    className="bg-white rounded-lg shadow-md p-6"
  >
    <div className="text-gray-500 mb-2">{title}</div>
    <div className="text-3xl font-bold text-indigo-600">{value}</div>
    <div className="mt-2 text-sm text-gray-500">{description}</div>
  </motion.div>
);

// Reusable component for package statistics
const PackageStatItem = ({ label, value, maxValue, color }) => (
  <div>
    <div className="text-sm text-gray-500 mb-1">{label}</div>
    <div className="flex justify-between items-center">
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, (value / maxValue) * 100)}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-2.5 rounded-full" style={{backgroundColor:color}}
        ></motion.div>
      </div>
      <span className="ml-4 whitespace-nowrap font-semibold" style={{color}}>
        ₹{value.toLocaleString("en-IN",{ maximumFractionDigits: 2 })} LPA
      </span>
    </div>
  </div>
);

const FacultyAnalytics = () => {
  const token = Cookies.get("userCookie");
  const [filters, setFilters] = useState({
    degreeProgram: "",
    branch: "",
    section: "",
    graduationYear: "",
  });
  const [isExporting, setIsExporting] = useState(false);

  // Fetch filter options
  const {
    data: filterOptions = {
      degreePrograms: [],
      branches: [],
      sections: [],
      graduationYears: [],
    },
  } = useQuery({
    queryKey: ["analyticsFilters"],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/analytics/filters`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes
  });

  // Fetch analytics data based on filters
  const {
    data: analytics,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["analytics", filters],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
        params: filters,
      });
      return response.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Handle filter changes
  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  // Reset all filters
  const resetFilters = () => {
    setFilters({
      degreeProgram: "",
      branch: "",
      section: "",
      graduationYear: "",
    });
  };

  // Export analytics to PDF
  const exportAnalytics = async () => {
    if (!analytics) return;

    try {
      setIsExporting(true);
      const { createAnalyticsPdf } = await import("./analyticsPdf");
      const pdf = createAnalyticsPdf({
        filters, totalStudents, totalPlaced, placementRate, averagePackage, samples: analytics.samples,
        placementStats: safeAnalytics.placementStats,
        companyData, roleData, cgpaData, backlogData,
      });
      const filename = `faculty-analytics${
        filters.degreeProgram ? "-" + filters.degreeProgram : ""
      }${filters.graduationYear ? "-" + filters.graduationYear : ""}.pdf`;

      pdf.save(filename);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      alert("Failed to export analytics. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <motion.div
          className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{
            duration: 1,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
        />
      </div>
    );
  }

  // Return early if no data
  if (!analytics) return null;

  // Ensure all data exists with default values
  const safeAnalytics = {
    placementStats: analytics.placementStats || {},
    cgpaRanges: analytics.cgpaRanges || {},
    companyStats: analytics.companyStats || {},
    roleStats: analytics.roleStats || {},
    backlogStats: analytics.backlogStats || { noBacklogs: 0, withBacklogs: 0 },
    industryStats: analytics.industryStats || {},
  };

  // Prepare chart data
  const placementTrends = Object.entries(safeAnalytics.placementStats)
    .sort(([yearA], [yearB]) => Number(yearA) - Number(yearB))
    .map(([year, stats]) => ({
      year,
      placed: stats.placedStudents || 0,
      total: stats.totalStudents || 0,
      rate: stats.totalStudents
        ? ((stats.placedStudents / stats.totalStudents) * 100).toFixed(1)
        : "0.0",
    }));

  const cgpaData = Object.entries(safeAnalytics.cgpaRanges)
    .sort(([rangeA], [rangeB]) => {
      const numA = parseFloat(rangeA.split("-")[0]) || 0;
      const numB = parseFloat(rangeB.split("-")[0]) || 0;
      return numA - numB;
    })
    .map(([range, count]) => ({ range, count: count || 0 }));

  const companyData = Object.entries(safeAnalytics.companyStats)
    .sort(([, a], [, b]) => b - a)
    .map(([company, count]) => ({ company, count: count || 0 }))
    .slice(0, 10);

  const roleData = Object.entries(safeAnalytics.roleStats)
    .sort(([, a], [, b]) => b - a)
    .map(([role, count]) => ({ role, count: count || 0 }))
    .slice(0, 8);

  const backlogData = [
    { name: "No Backlogs", value: safeAnalytics.backlogStats.noBacklogs || 0 },
    {
      name: "With Backlogs",
      value: safeAnalytics.backlogStats.withBacklogs || 0,
    },
  ];

  // Calculate summary statistics
  const placementStatsValues = Object.values(safeAnalytics.placementStats);
  const packageCount = placementStatsValues.reduce((sum, stat) => sum + stat.packageCount, 0);
  const averagePackage = packageCount
    ? placementStatsValues.reduce((sum, stat) => sum + stat.averagePackage * stat.packageCount, 0) / packageCount
    : 0;

  const maxPackage =
    placementStatsValues.length > 0
      ? Math.max(
          ...placementStatsValues.map((stats) => stats.highestPackage || 0)
        )
      : 0;

  // Prepare filter options
  const selectOptions = {
    degreeProgram: [
      { value: "", label: "All Degree Programs" },
      ...filterOptions.degreePrograms.map((program) => ({
        value: program,
        label: program,
      })),
    ],
    branch: [
      { value: "", label: "All Branches" },
      ...filterOptions.branches.map((branch) => ({
        value: branch,
        label: branch,
      })),
    ],
    section: [
      { value: "", label: "All Sections" },
      ...filterOptions.sections.map((section) => ({
        value: section,
        label: section,
      })),
    ],
    graduationYear: [
      { value: "", label: "All Graduation Years" },
      ...filterOptions.graduationYears.map((year) => ({
        value: year.toString(),
        label: year.toString(),
      })),
    ],
  };

  const isFilterDisabled = (filterType) => {
    switch (filterType) {
      case "branch":
        return !filters.degreeProgram;
      case "section":
        return !filters.branch;
      default:
        return false;
    }
  };

  // Get selected options
  const selectedOptions = {
    degreeProgram: selectOptions.degreeProgram.find(
      (option) => option.value === filters.degreeProgram
    ),
    branch: selectOptions.branch.find(
      (option) => option.value === filters.branch
    ),
    section: selectOptions.section.find(
      (option) => option.value === filters.section
    ),
    graduationYear: selectOptions.graduationYear.find(
      (option) => option.value === filters.graduationYear
    ),
  };

  // Calculate summary statistics
  const totalStudents = placementStatsValues.reduce(
    (sum, stat) => sum + (stat.totalStudents || 0),
    0
  );

  const totalPlaced = placementStatsValues.reduce(
    (sum, stat) => sum + (stat.placedStudents || 0),
    0
  );

  const placementRate =
    totalStudents > 0
      ? ((totalPlaced / totalStudents) * 100).toFixed(1)
      : "0.0";

  return (
    <motion.div
      id="analytics-dashboard"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen"
    >
      {/* Header */}
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="mb-8 flex flex-col md:flex-row gap-4 flex-wrap justify-between items-center"
      >
        <h1 className="text-3xl font-bold text-indigo-800 mb-4 md:mb-0">
          Faculty Analytics Dashboard
        </h1>
        <div className="flex flex-wrap gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={refetch}
            className="flex items-center px-4 py-2 bg-white text-indigo-600 rounded-md border border-indigo-200 hover:bg-indigo-50 transition duration-300 ease-in-out"
            disabled={isExporting}
          >
            <RefreshCw size={18} className="mr-2" />
            Refresh
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={exportAnalytics}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition duration-300 ease-in-out"
            disabled={isExporting}
          >
            <Download size={18} className="mr-2" />
            {isExporting ? "Exporting..." : "Export PDF"}
          </motion.button>
        </div>
      </motion.div>

      {analytics.samples > 0 && (
        <p className="mb-4 text-sm text-slate-600">
          This report includes {simulatedCount(analytics.samples)}.
        </p>
      )}
      {/* Filters */}
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="bg-white rounded-lg shadow-md p-6 mb-8"
      >
        <div className="flex items-center mb-4">
          <Filter size={24} className="text-indigo-600 mr-2" />
          <h2 className="text-2xl font-bold text-gray-800">
            Analytics Filters
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <CustomSelect
            options={selectOptions.degreeProgram}
            value={selectedOptions.degreeProgram}
            onChange={(option) =>
              handleFilterChange("degreeProgram", option.value)
            }
            placeholder="Select Degree Program"
          />
          <CustomSelect
            options={selectOptions.branch}
            value={selectedOptions.branch}
            onChange={(option) => handleFilterChange("branch", option.value)}
            placeholder="Select Branch"
            isDisabled={isFilterDisabled("branch")}
          />
          <CustomSelect
            options={selectOptions.section}
            value={selectedOptions.section}
            onChange={(option) => handleFilterChange("section", option.value)}
            placeholder="Select Section"
            isDisabled={isFilterDisabled("section")}
          />
          <CustomSelect
            options={selectOptions.graduationYear}
            value={selectedOptions.graduationYear}
            onChange={(option) =>
              handleFilterChange("graduationYear", option.value)
            }
            placeholder="Select Graduation Year"
          />
        </div>
        <div className="mt-4 flex justify-end">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={resetFilters}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition duration-300 ease-in-out"
            disabled={isExporting}
          >
            <RotateCcw size={18} className="mr-2" />
            Reset Filters
          </motion.button>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Summary Cards - Keep these spanning full width */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="col-span-1 md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <SummaryCard
            title="Total Students"
            value={totalStudents}
            description="Across all academic years"
          />
          <SummaryCard
            title="Placement Rate"
            value={`${placementRate}%`}
            description="Students with at least one recorded offer"
          />
          <SummaryCard
            title="Average Package"
            value={`₹${averagePackage.toFixed(2)} LPA`}
            description="Across recorded offers with an annual CTC"
          />
        </motion.div>

      </div>
      <div className="portal-plots mt-5">
        <PlacementTrend rows={placementTrends} />
        <Trend bars title="CGPA distribution" subtitle="Student count by CGPA range"
          data={cgpaData.map(r => ({label:r.range, count:r.count}))}
          options={[{key:"count", label:"Students", color:"#00877b"}]} />
        <Rankings companies title="Offers by company" subtitle="Select a recruiter for its rank in the top ten."
          rows={companyData.map(r => ({name:r.company, value:r.count}))} />
        <Rankings title="Offers by role" subtitle="Select a role to compare offer counts."
          rows={roleData.map(r => ({name:r.role, value:r.count}))} />
        <Trend bars title="Backlog status" subtitle="Students with and without backlogs"
          data={backlogData.map(r => ({label:r.name, count:r.value}))}
          options={[{key:"count", label:"Students", color:"#2875d1"}]} />
        <Trend title="Annual packages" subtitle="By graduation year, in LPA"
          data={placementTrends.filter(r => /^\d{4}$/.test(r.year) && safeAnalytics.placementStats[r.year].packageCount > 0)
            .map(r => ({...safeAnalytics.placementStats[r.year], label:r.year}))}
          options={[{key:"averagePackage",label:"Average",unit:" LPA"},{key:"medianPackage",label:"Median",unit:" LPA",color:"#00877b"},
            {key:"highestPackage",label:"Highest",unit:" LPA",color:"#2875d1"}]} />
      </div>

      {/* Package Statistics */}
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {Object.entries(safeAnalytics.placementStats).filter(([,stats]) => stats.packageCount > 0).map(([year, stats]) => (
          <div key={year} className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-bold mb-4 text-indigo-700">
              {year} Package Statistics
            </h2>
            <div className="space-y-4">
              <PackageStatItem
                label="Highest Package"
                value={stats.highestPackage || 0}
                maxValue={maxPackage || 1}
                color="#007e71"
              />
              <PackageStatItem
                label="Median Package"
                value={stats.medianPackage || 0}
                maxValue={maxPackage || 1}
                color="#2367c1"
              />
              <PackageStatItem
                label="Lowest Package"
                value={stats.lowestPackage || 0}
                maxValue={maxPackage || 1}
                color="#4a40d7"
              />
              <div className="mt-2 pt-2 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Placement Rate:</span>
                  <span className="font-semibold text-indigo-600">
                    {stats.totalStudents
                      ? (
                          ((stats.placedStudents || 0) / stats.totalStudents) *
                          100
                        ).toFixed(1)
                      : "0.0"}
                    %
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
};

export default FacultyAnalytics;
