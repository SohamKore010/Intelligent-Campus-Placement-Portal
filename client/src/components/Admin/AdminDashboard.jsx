import { simulatedCount } from "../Portal/recordLabels.js";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import axios from "axios";
import { Trend } from "../Portal/Charts";
import { Welcome } from "../Portal/Identity";
import Cookies from "js-cookie";
import ErrorOverlay from "../Global/ErrorOverlay";
import LoadingOverlay from "../Global/LoadingOverlay";

const AdminDashboard = () => {
  const jwtToken = Cookies.get("userCookie");

  const fetchDashboardData = () => {
    return axios.get(
      `${import.meta.env.VITE_SERVER_API_URL}/admin/dashboard`,
      {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      }
    );
  };

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: fetchDashboardData,
    staleTime: 0,
  });

  if (isLoading) return <LoadingOverlay />;
  if (isError || !data?.data?.insights || !Array.isArray(data.data.enrollments)) {
    return <ErrorOverlay statusCode={error?.response?.status ?? 500} />;
  }

  const { insights, enrollments } = data.data;
  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "short", year: "numeric", timeZone: "UTC",
  });

  const graphData = enrollments.map(({ month, count }) => ({
    label: monthLabel.format(new Date(month + "-01T00:00:00Z")), count,
  }));

  const hour = new Date().getHours();

  // Determine the time of day
  const getGreeting = () => {
    if (hour < 12) {
      return "Good Morning";
    } else if (hour < 18) {
      return "Good Afternoon";
    } else {
      return "Good Evening";
    }
  };

  return (
    <div className="portal-board">
      <Welcome role="Admin" title={getGreeting() + ", " + data.data.name} />

      {data.data.samples > 0 && (
        <p className="text-sm text-slate-600">
          Totals include {simulatedCount(data.data.samples)} without login access.
        </p>
      )}
      <div className="board-metrics admin-metrics">
        {Object.entries(insights).map(([key, value]) => (
          <div
            key={key}
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
          >
            <h3 className="text-lg font-medium text-gray-500 capitalize">
              {key.replace(/([A-Z])/g, " $1").trim()}
            </h3>
            <p className="text-3xl font-bold text-indigo-600 mt-2">{value.toLocaleString("en-IN")}</p>
          </div>
        ))}
      </div>

      <Trend title="Enrollment trends" subtitle="Students added each month" data={graphData}
        options={[{key:"count", label:"New students"}]} />
    </div>
  );
};

export default AdminDashboard;
