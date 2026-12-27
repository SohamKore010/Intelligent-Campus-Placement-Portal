import { useQueryClient } from "@tanstack/react-query";
import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { accountArea } from "../Account/accountArea";
import { Settings, LogOut, User } from "lucide-react";
import Cookies from "js-cookie";
import { clearAuth } from "../../redux/authSlice";
import { Brand, StudentAvatar, FacultyAvatar } from "../Portal/Identity";

const Header = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const { role: accountRole, userId } = useSelector((state) => state.auth);
  const role = accountRole?.toLowerCase();
  const menu = useRef(null);
  const trigger = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => setIsProfileOpen(false), [pathname]);
  useEffect(() => {
    if (!isProfileOpen) return;
    function closeOutside(event) {
      if (!menu.current?.contains(event.target)) setIsProfileOpen(false);
    }
    function dismiss(event) {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", dismiss);
    };
  }, [isProfileOpen]);

  const toggleProfile = () => setIsProfileOpen((open) => !open);

  return (
    <header className="bg-white shadow-sm w-full fixed top-0 left-0 h-16 z-50 border-b border-indigo-100">
      <div className="container mx-auto px-4 flex items-center justify-between h-full">
        <Link to={"/" + accountArea(role) + "/dashboard"} className="rounded-lg focus-visible:ring-2 focus-visible:ring-indigo-500">
          <Brand />
        </Link>
        <div className="relative" ref={menu}>
          <button
            ref={trigger}
            type="button"
            aria-label="Account menu"
            aria-expanded={isProfileOpen}
            onClick={toggleProfile}
            className="rounded-full bg-indigo-50 text-indigo-700 hover:ring-2 hover:ring-indigo-300"
          >
            {role === "student" ? (
              <StudentAvatar student={{ id: userId }} size={40} />
            ) : ["head", "coordinator"].includes(role) ? (
              <FacultyAvatar faculty={{ id: userId, role }} size={40} />
            ) : (
              <User size={40} className="p-2" />
            )}
          </button>
          {isProfileOpen && <ProfileDropdown role={role} close={() => setIsProfileOpen(false)} />}
        </div>
      </div>
    </header>
  );
};

const ProfileDropdown = ({ role, close }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cache = useQueryClient();

  const area = accountArea(role);
  const handleLogout = () => {
    Cookies.remove("userCookie");
    dispatch(clearAuth());
    cache.clear();
    navigate("/login/" + area, { replace: true });
  };
  const menuItems = [
    { icon: User, text: "Profile", onClick: () => navigate("/" + area + "/profile") },
    { icon: Settings, text: "Settings", onClick: () => navigate("/" + area + "/settings") },
    { icon: LogOut, text: "Logout", onClick: handleLogout },
  ];

  return (
    <div className="absolute right-0 top-12 w-48 bg-white rounded-lg shadow-xl py-2 z-50 border border-indigo-100">
      {menuItems.map((item) => (
        <button
          key={item.text}
          type="button"
          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 transition-colors duration-200"
          onClick={() => {
            close();
            item.onClick();
          }}
        >
          <item.icon size={18} className="mr-2 text-indigo-600" />
          {item.text}
        </button>
      ))}
    </div>
  );
};

export default Header;
