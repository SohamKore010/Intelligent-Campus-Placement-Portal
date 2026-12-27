import React from "react";
import { Welcome, UniversityMark } from "../Portal/Identity";
import { PlacementTrend } from "../Portal/Charts";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import ErrorOverlay from "../Global/ErrorOverlay";
import LoadingOverlay from "../Global/LoadingOverlay";
import Cookies from "js-cookie";

const FacultyDashboard = () => {
  const navigate = useNavigate();
  const jwtToken = Cookies.get("userCookie");

  const fetchDashboardData = async () => {
    const response = await axios.get(
      `${import.meta.env.VITE_SERVER_API_URL}/faculty/dashboard`,
      {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      }
    );
    return response.data;
  };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["faculty", "dashboard"],
    queryFn: fetchDashboardData,
    staleTime: 5 * 60 * 1000,
    enabled: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: false,
    refetchInterval: 5000,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const handleUniversityProfile = () => {
    navigate(`/university/${university._id}`);
  };

  if (isLoading) return <LoadingOverlay />;

  if (isError) {
    console.error(error);
    if (error?.response?.status === 401) {
      return <ErrorOverlay statusCode={401} />;
    }
    return <ErrorOverlay message={error?.response?.data?.message || error.message} />;
  }

  if (!data) {
    return <ErrorOverlay statusCode={404} message="No data available" />;
  }

  const { university, faculty, placementStats, academicYear } = data;

  if (!university || !faculty) {
    return <ErrorOverlay statusCode={404} message="Missing required data" />;
  }

  const insights = {
    totalPlacedStudents: data.studentInsights.totalPlacedStudents,
    totalEligibleStudents: data.studentInsights.totalEligibleStudents,
    highestPackage: data.studentInsights.highestPackage,
    averagePackage: data.studentInsights.averagePackage,
  };

  const placementTrends = Object.entries(placementStats || {})
    .sort(([yearA], [yearB]) => Number(yearA) - Number(yearB))
    .map(([year, stats]) => ({
      year: year,
      placed: stats.placedStudents || 0,
      total: stats.totalStudents || 0,
      rate: stats.totalStudents
        ? ((stats.placedStudents / stats.totalStudents) * 100).toFixed(1)
        : "0.0",
    }));

  return (
    <div className="portal-board">
      <Welcome role="Faculty" faculty={faculty} title={getGreeting() + ", " + faculty.name} />

      {data.samples > 0 && (
        <p className="text-sm text-slate-600">Includes {data.samples.toLocaleString("en-IN")} demo students.</p>
      )}
      {/* University Profile Card */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="p-6 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center space-x-4">
            <UniversityMark name={university.name} fallback={university.logo} size={56} />
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {university.name}
              </h2>
              <a
                href={university.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-700 text-sm"
              >
                {university.website}
              </a>
            </div>
          </div>
          <button
            onClick={handleUniversityProfile}
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold 
                     hover:bg-indigo-700 transition-colors duration-200 shadow-md
                     flex items-center space-x-2"
          >
            <span>View University Profile</span>
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Insights Grid */}
      <div className="board-metrics">
        {Object.entries(insights).map(([key, value]) => {
          const formattedKey = key
            .replace(/([A-Z])/g, " $1")
            .trim()
            .replace(/^Total /i, ""); // Removes "Total " from beginning if present

          return (
            <div
              key={key}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <h3 className="text-lg font-medium text-gray-500 capitalize">
                {`${formattedKey} · ${academicYear || "N/A"}`}
              </h3>
              <p className="text-3xl font-bold text-indigo-600 mt-2">
                {key.endsWith("Package") ? value.toFixed(2) : value}
                {key.endsWith("Package") ? " LPA" : ""}
              </p>
            </div>
          );
        })}
      </div>

      <PlacementTrend rows={placementTrends} />
    </div>
  );
};

export default FacultyDashboard;
