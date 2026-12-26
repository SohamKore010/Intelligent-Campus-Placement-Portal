import React, { useEffect } from "react";
import LoginPage from "../../Portal/LoginPage";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import Cookies from "js-cookie";
import { setTokenAndRole } from "../../../redux/authSlice";

const StudentLogin = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const token = Cookies.get("userCookie");
    if (token) {
      navigate("/student/dashboard");
    }
  }, [navigate]);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const response = await fetch(
        `${import.meta.env.VITE_SERVER_API_URL}/student/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(credentials),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      return data;
    },
    onSuccess: async (data) => {
      Cookies.set("userCookie", data.data.token, { expires: 1 });
      dispatch(
        setTokenAndRole({
          token: data.data.token,
        })
      );
      await navigate(data.redirect);
    },
  });

  return <LoginPage role="student" mutation={loginMutation} />;
};

export default React.memo(StudentLogin);
