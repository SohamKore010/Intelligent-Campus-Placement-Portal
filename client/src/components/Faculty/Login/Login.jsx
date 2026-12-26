import React, { useEffect } from "react";
import LoginPage from "../../Portal/LoginPage";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import Cookies from "js-cookie";
import { setTokenAndRole } from "../../../redux/authSlice";

const FacultyLogin = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const authToken = useSelector((state) => state.auth.token);

  useEffect(() => {
    if (authToken || Cookies.get("userCookie")) {
      navigate("/faculty/dashboard");
    }
  }, [authToken, navigate]);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const response = await fetch(
        `${import.meta.env.VITE_SERVER_API_URL}/faculty/login`,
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
    onSuccess: (data) => {
      Cookies.set("userCookie", data.token, { expires: 1 });
      dispatch(
        setTokenAndRole({
          token: data.token,
        })
      );
      queryClient.setQueryData(["facultyUser"], data.faculty);
      navigate(`/faculty/dashboard`);
    },
  });

  return <LoginPage role="faculty" mutation={loginMutation} />;
};

export default React.memo(FacultyLogin);
