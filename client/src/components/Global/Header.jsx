import { useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { Settings, LogOut, User } from "lucide-react";
import Cookies from "js-cookie";
import { clearAuth } from "../../redux/authSlice";
import { Brand, StudentAvatar, FacultyAvatar } from "../Portal/Identity";
import { getUserRole, getUserId } from "../../utils/auth";

const Header = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const role = getUserRole();
  const toggleProfile = () => setIsProfileOpen(open => !open);

  return (
    <header className="bg-white shadow-sm w-full fixed top-0 left-0 h-16 z-50 border-b border-indigo-100">
      <div className="container mx-auto px-4 flex items-center justify-between h-full">
        <Brand />
        <div className="relative">
          <button type="button" aria-label="Account menu" aria-expanded={isProfileOpen} onClick={toggleProfile}
            className="rounded-full bg-indigo-50 text-indigo-700 hover:ring-2 hover:ring-indigo-300">
            {role === "student"
              ? <StudentAvatar student={{id:getUserId()}} size={40} />
              : ["head", "coordinator"].includes(role)
              ? <FacultyAvatar faculty={{id: getUserId(), role}} size={40} />
              : <User size={40} className="p-2" />}
          </button>
          <AnimatePresence>
            {isProfileOpen && <ProfileDropdown />}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

const ProfileDropdown = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cache = useQueryClient();
  const role = getUserRole();

  const getLoginPath = (userRole) => {
    const loginPaths = {
      "super admin": "/login/admin",
      admin: "/login/admin",
      head: "/login/faculty",
      coordinator: "/login/faculty",
      student: "/login/student",
    };
    return loginPaths[userRole] || "/login/student";
  };

  const handleLogout = () => {
    try {
      // Remove the cookie
      Cookies.remove("userCookie");

      // Clear the auth state in Redux
      dispatch(clearAuth());
      cache.clear();

      // Get the appropriate login path based on user role
      const loginPath = getLoginPath(role);

      // Navigate to login page - this will trigger ProtectedRoute's logic
      navigate(loginPath, { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const openProfileComponent = () => {
    navigate("/user/profile");
  };

  const menuItems = [
    { icon: User, text: "Profile", onClick: openProfileComponent },
    { icon: Settings, text: "Settings", href: "#" },
    { icon: LogOut, text: "Logout", onClick: handleLogout },
  ];

  return (
    <motion.div
      className="absolute right-0 top-12 w-48 bg-white rounded-lg shadow-xl py-2 z-50 border border-indigo-100"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {menuItems.map((item, index) => (
        <button
          key={index}
          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 transition-colors duration-200"
          onClick={item.onClick}
        >
          <item.icon size={18} className="mr-2 text-indigo-600" />
          {item.text}
        </button>
      ))}
    </motion.div>
  );
};

export default Header;
