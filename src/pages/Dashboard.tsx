import { useAuth } from "@/contexts/AuthContext";
import DashboardIndividual from "@/pages/DashboardIndividual";
import HospitalDashboard from "@/pages/HospitalDashboard";

const Dashboard = () => {
  const { userType } = useAuth();
  return userType === "hospital" ? <HospitalDashboard /> : <DashboardIndividual />;
};

export default Dashboard;
