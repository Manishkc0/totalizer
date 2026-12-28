import {redirect} from "next/navigation";
import Dashboard from "@/components/Dashboard";
import {getCurrentUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export const dynamic="force-dynamic";
export default async function Home(){
  const user=await getCurrentUser();
  if(!user)redirect("/login");
  const startOfDay=new Date();
  startOfDay.setHours(0,0,0,0);
  const [totalPlants,totalIndustries,readingsToday,activeOperators,pendingAlerts,plantGroups,recent] = await Promise.all([
    prisma.plant.count({where:{isEnabled:true}}),
    prisma.industry.count({where:{isActive:true}}),
    prisma.reading.count({where:{capturedAt:{gte:startOfDay}}}),
    prisma.user.count({where:{role:"OPERATOR",isActive:true}}),
    prisma.alertRule.count({where:{enabled:true}}),
    prisma.plant.groupBy({by:["type"],where:{isEnabled:true},_count:{_all:true}}),
    prisma.reading.findMany({take:12,orderBy:{capturedAt:"desc"},select:{id: true,meter:{select:{name:true}},plant:{select:{type:true}},capturedAt:true,initialValue:true,finalValue:true,operator:{select:{name:true}},status:true}}),
  ]);
  const plantCounts={ETP:0,WTP:0,STP:0};
  for(const group of plantGroups) plantCounts[group.type]=group._count._all;
  const recentReadings=recent.map((reading)=>({
    id:reading.id,meter:reading.meter.name,plant:reading.plant.type,
    date:reading.capturedAt.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}),
    time:reading.capturedAt.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}),
    start:reading.initialValue.toNumber(),end:reading.finalValue.toNumber(),operator:reading.operator.name,
    status:reading.status.replaceAll("_"," "),
  }));
  return <Dashboard userName={user.name} data={{totalPlants,totalIndustries,readingsToday,activeOperators,pendingAlerts,plantCounts,recentReadings}}/>;
}
