import React from "react";
import LoginPage from "../../Portal/LoginPage";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import Cookies from "js-cookie";
import { toast } from "react-toastify";
import axios from "axios";
import { setTokenAndRole } from "../../../redux/authSlice";

const AdminLogin = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const authToken = useSelector((state) => state.auth.token);

  React.useEffect(() => {
    if (authToken || Cookies.get("userCookie")) {
      navigate("/admin/dashboard");
    }
  }, [authToken, navigate]);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const response = await axios.post(
        `${import.meta.env.VITE_SERVER_API_URL}/admin/login`,
        credentials,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    },
    onSuccess: (data) => {
      Cookies.set("userCookie", data.token);
      dispatch(
        setTokenAndRole({
          token: data.token,
        })
      );
      toast.success(data.message);
      navigate("/admin/dashboard");
    },
    onError: (error) => {
      const errorMessage =
        error.response?.data?.message || error.message || "Login failed";
      toast.error(errorMessage);
    },
  });

  return <LoginPage role="admin" mutation={loginMutation} />;
};

export default React.memo(AdminLogin);
