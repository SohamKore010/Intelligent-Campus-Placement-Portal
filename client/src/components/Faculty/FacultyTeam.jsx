import { FacultyAvatar } from "../Portal/Identity";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Search, Plus, Mail, Phone, Book } from "lucide-react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import LoadingOverlay from "../Global/LoadingOverlay";
import ErrorOverlay from "../Global/ErrorOverlay";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import Modal from "../Global/Modal";
import NoItems from "../Global/noItems";

const FacultyTeam = () => {
  const [filter, setFilter] = useState("All");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const queryClient = useQueryClient();
  const { token: jwtToken, userId: currentUserId, role } = useSelector(state => state.auth);

  const filterOptions = ["All", "Head", "Coordinator"];

  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["faculty", "team", currentUserId],
    queryFn: async () => {
      const response = await axios.get(
        import.meta.env.VITE_SERVER_API_URL + "/faculty/team",
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
          },
        }
      );
      return response.data;
    },
    enabled: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: false,
    refetchInterval: 5000,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const faculty = response?.faculty || [];

  const handleViewProfile = (faculty) => {
    setSelectedFaculty(faculty);
    setIsProfileModalOpen(true);
  };

  const university = faculty.find(member => member._id === currentUserId)?.university;
  const canAdd = role === "Head" && university?._id;

  const handleAddFaculty = async (fields) => {
    const { data } = await axios.post(
      import.meta.env.VITE_SERVER_API_URL + "/admin/faculty",
      { ...fields, role: "Coordinator", universityId: university._id },
      { headers: { Authorization: "Bearer " + jwtToken } }
    );
    setSearchQuery("");
    setFilter("All");
    setIsAddModalOpen(false);
    toast.success(data.message);
    queryClient.invalidateQueries({ queryKey: ["faculty"] });
    queryClient.invalidateQueries({ queryKey: ["university", university._id] });
  };

  const filteredFaculty = faculty
    .filter((member) => filter === "All" || member?.role === filter)
    .filter(
      (member) =>
        (member?.name?.toLowerCase() || "").includes(
          searchQuery.toLowerCase()
        ) ||
        (member?.role?.toLowerCase() || "").includes(
          searchQuery.toLowerCase()
        ) ||
        (member?.university?.name?.toLowerCase() || "").includes(
          searchQuery.toLowerCase()
        )
    )
    .sort((a, b) => {
      if (a._id === currentUserId) return -1;
      if (b._id === currentUserId) return 1;
      return 0;
    });

  if (isLoading) return <LoadingOverlay />;

  if (isError) {
    if (error?.response?.status === 401)
      return <ErrorOverlay statusCode={401} />;
    console.error(error);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <h1 className="text-3xl font-semibold text-indigo-600">
            Faculty Members
          </h1>
          {canAdd ? (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition duration-300 flex items-center shadow-sm"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add Faculty
            </button>
          ) : (
            <p className="text-sm text-slate-600">
              {role === "Head" ? "University unavailable. Reload your team to add faculty." :
                "Contact your university Head or an admin to add faculty."}
            </p>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow">
            <input
              type="search"
              placeholder="Search by name, role, or university..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            />
            <Search className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
          </div>

          <div className="relative w-full md:w-64">
            <select
              className="w-full appearance-none bg-white border border-gray-200 rounded-lg py-2 px-4 pr-8 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {filterOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown className="h-4 w-4 text-gray-500 absolute right-3 top-1/2 transform -translate-y-1/2" />
          </div>
        </div>
      </div>

      {filteredFaculty.length !== 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFaculty.map((member) => (
              <FacultyCard
                key={member._id}
                faculty={member}
                onViewProfile={() => handleViewProfile(member)}
                isCurrentUser={member._id === currentUserId}
              />
            ))}
          </div>

          <AnimatePresence>
            {isProfileModalOpen && selectedFaculty && (
              <ProfileModal
                onClose={() => setIsProfileModalOpen(false)}
                faculty={selectedFaculty}
              />
            )}
          </AnimatePresence>
        </>
      ) : (
        <NoItems />
      )}
      <AnimatePresence>
        {canAdd && isAddModalOpen && (
          <AddFacultyModal
            university={university}
            onClose={() => setIsAddModalOpen(false)}
            onAddFaculty={handleAddFaculty}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const FacultyCard = ({ faculty, onViewProfile, isCurrentUser }) => {
  return (
    <Motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden border border-gray-100"
    >
      <div className="faculty-portrait">
        <FacultyAvatar faculty={faculty} size={108} />
      </div>
      <div className="p-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {faculty.name}
            </h2>
            <p className="text-indigo-600 font-medium">{faculty.role}</p>
            <p className="text-gray-600 text-sm">{faculty.university?.name}</p>
          </div>
        </div>

        <div className="mt-4">
          {isCurrentUser ? (
            <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
              You
            </div>
          ) : (
            <div className="flex space-x-3">
              <button
                onClick={onViewProfile}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition duration-300"
              >
                View Profile
              </button>
              <button className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition duration-300">
                Message
              </button>
            </div>
          )}
        </div>
      </div>
    </Motion.div>
  );
};

const AddFacultyModal = ({ university, onClose, onAddFaculty }) => {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm();
  async function submit(fields) {
    try {
      await onAddFaculty(fields);
    } catch (error) {
      setError("root", {
        message: error.response?.data?.message || "Could not add the coordinator. Check your team before retrying.",
      });
    }
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 p-2.5 font-normal focus:ring-2 focus:ring-indigo-500";
  return (
    <Modal onClose={() => !isSubmitting && onClose()} title="Add Faculty">
      <form onSubmit={handleSubmit(submit)} className="space-y-4 text-sm font-medium text-slate-800">
        <p className="rounded-lg bg-indigo-50 p-3 text-indigo-900">
          Coordinator · {university.name}
        </p>
        <label className="block">Full name
          <input className={input} required maxLength={120} autoComplete="off"
            {...register("name", { validate: value => !!value.trim() || "Enter a name." })} />
        </label>
        <label className="block">Email
          <input className={input} required type="email" autoComplete="off" {...register("email")} />
        </label>
        <label className="block">Phone number
          <input className={input} required type="tel" pattern="[0-9]{10}" maxLength={10}
            title="Enter a 10-digit phone number" autoComplete="off" {...register("phoneNumber")} />
        </label>
        <label className="block">Initial password
          <input className={input} required type="password" minLength={12} autoComplete="new-password"
            {...register("initialPassword", {
              validate: value => (value.trim().length >= 12 && new TextEncoder().encode(value).length <= 72)
                || "Use at least 12 characters and no more than 72 bytes.",
            })} />
        </label>
        <p className="font-normal text-slate-600">Use at least 12 characters. Share the password privately. No invitation email will be sent.</p>
        {Object.values(errors).map(error => <p key={error.message} role="alert" className="text-red-700">{error.message}</p>)}
        <button type="submit" disabled={isSubmitting}
          className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60">
          {isSubmitting ? "Adding…" : "Add Coordinator"}
        </button>
      </form>
    </Modal>
  );
};

const ProfileModal = ({ onClose, faculty }) => {
  return (
    <Modal onClose={onClose} title="Faculty Profile">
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <FacultyAvatar faculty={faculty} size={80} />
          <div>
            <h3 className="text-xl font-semibold text-gray-800">
              {faculty.name}
            </h3>
            <p className="text-indigo-600">{faculty.role}</p>
            <p className="text-gray-600">{faculty.university?.name}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center space-x-3 text-gray-600">
            <Mail className="h-5 w-5" />
            <span>{faculty.email}</span>
          </div>
          <div className="flex items-center space-x-3 text-gray-600">
            <Phone className="h-5 w-5" />
            <span>{faculty.phoneNumber}</span>
          </div>
          {faculty.specialization && <div className="flex items-center space-x-3 text-gray-600">
            <Book className="h-5 w-5" />
            <span>{faculty.specialization}</span>
          </div>}
        </div>

        <div className="flex space-x-3">
          <button className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition duration-300">
            Edit Profile
          </button>
          <button className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition duration-300">
            Send Message
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default FacultyTeam;
