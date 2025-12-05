'use server';

import { prisma } from '@/lib/prisma';
import { calculatePeriod } from '@/utils';
import { revalidatePath } from 'next/cache';
import z from 'zod';

const appointmentSchema = z.object({
  tutorName: z.string().min(1),
  petName: z.string().min(1),
  phone: z.string().min(1),
  description: z.string().min(1),
  scheduleAt: z.date(),
});

type Appointment = z.infer<typeof appointmentSchema>;

export async function createAppointment(data: Appointment) {
  try {
    const parsedData = appointmentSchema.parse(data);

    const { scheduleAt } = parsedData;
    const hour = scheduleAt.getHours();

    const { isMorning, isAfternoon, isEvening } = calculatePeriod(hour);

    if (!isMorning && !isAfternoon && !isEvening) {
      return {
        error:
          'Agendamentos só podem ser feitos entre 9h e 12h, 13h e 18h ou 19h e 21h',
      };
    }

    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        scheduleAt,
      },
    });

    if (existingAppointment) {
      return {
        error: 'Este horário já está reservado',
      };
    }

    await prisma.appointment.create({
      data: {
        ...parsedData,
      },
    });

    revalidatePath('/');
  } catch (error) {
    console.log(error);

    return {
      error: 'Erro ao criar o agendamento. Tente novamente!',
    };
  }

  return {};
}

export async function updateAppointment(id: string, data: Appointment) {
  try {
    const parsedData = appointmentSchema.parse(data);

    const { scheduleAt } = parsedData;
    const hour = scheduleAt.getHours();

    const { isMorning, isAfternoon, isEvening } = calculatePeriod(hour);

    if (!isMorning && !isAfternoon && !isEvening) {
      return {
        error:
          'Agendamentos só podem ser feitos entre 9h e 12h, 13h e 18h ou 19h e 21h',
      };
    }

    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        scheduleAt,
        id: {
          not: id,
        },
      },
    });

    if (existingAppointment) {
      return {
        error: 'Este horário já está reservado',
      };
    }

    await prisma.appointment.update({
      where: {
        id,
      },
      data: {
        ...parsedData,
      },
    });

    revalidatePath('/');
  } catch (error) {
    console.log(error);

    return {
      error: 'Erro ao atualizar o agendamento. Tente novamente!',
    };
  }
}

export async function deleteAppointment(id: string) {
  try {
    await prisma.appointment.delete({
      where: {
        id,
      },
    });
    revalidatePath('/');
  } catch (error) {
    console.log(error);

    return {
      error: 'Erro ao deletar o agendamento. Tente novamente!',
    };
  }
}
