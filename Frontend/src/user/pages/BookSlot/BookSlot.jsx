import axios from "axios";
import React, { useEffect, useState } from "react";
import styles from "./BookSlot.module.css";
import UserNavbar from "../../components/UserNavbar/UserNavbar";
import { useParams, useNavigate } from "react-router-dom";

const BookSlot = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [bookedSlots, setBookedSlots] = useState([]);

  /* MIN DATE */
  const getMinDate = () => {
    const now = new Date();
    const minDateObj = new Date();

    if (now.getHours() >= 18) {
      minDateObj.setDate(minDateObj.getDate() + 1);
    }

    minDateObj.setMinutes(
      minDateObj.getMinutes() - minDateObj.getTimezoneOffset()
    );

    return minDateObj.toISOString().split("T")[0];
  };

  const minDate = getMinDate();

  /* CONVERT 24hr TO 12hr */
  const format12Hour = (time) => {
    let [h, m] = time.split(":");

    let hour = parseInt(h);
    let ampm = hour >= 12 ? "PM" : "AM";

    hour = hour % 12;
    hour = hour ? hour : 12;

    return `${hour}:${m} ${ampm}`;
  };

  /* GENERATE SLOTS */
  const generateSlots = () => {
    let slots = [];

    for (let h = 9; h < 18; h++) {
      let hour = String(h).padStart(2, "0");
      let next = String(h + 1).padStart(2, "0");

      slots.push(`${hour}:00-${hour}:30`);
      slots.push(`${hour}:30-${next}:00`);
    }

    return slots;
  };

  /* CHECK BOOKED SLOT */
  const isBooked = (slot) => {
    const [s, e] = slot.split("-");

    return bookedSlots.some(
      (b) =>
        b.slot_start_time.slice(0, 5) === s &&
        b.slot_end_time.slice(0, 5) === e
    );
  };

  /* CHECK PAST SLOT FOR TODAY */
  const isPastSlot = (slot) => {
    if (!date) return false;

    const now = new Date();

    const todayStr = now.toISOString().split("T")[0];

    if (date !== todayStr) return false;

    const [slotStart] = slot.split("-");
    const [h, m] = slotStart.split(":");

    const slotDateTime = new Date();
    slotDateTime.setHours(parseInt(h), parseInt(m), 0, 0);

    return slotDateTime <= now;
  };

  /* BOOK SLOT */
  const handleBooking = () => {
    if (!date || !start || !end) {
      alert("Please select a slot");
      return;
    }

    axios
      .post("http://127.0.0.1:8000/CreateBooking/", {
        charger_id: id,
        charging_date: date,
        slot_start_time: start,
        slot_end_time: end,
        user_id: sessionStorage.getItem("uId"),
      })
      .then((res) => {
        alert(res.data.message);

        if (res.data.status === "success") {
          navigate(`/user/booking-summary/${res.data.booking_id}`);
        }

        setStart("");
        setEnd("");
        loadBookedSlots(date);
      })
      .catch((error) => {
        alert(error.response?.data?.message || "Booking failed");
      });
  };

  /* LOAD BOOKED SLOTS */
  const loadBookedSlots = (selectedDate) => {
    axios
      .post("http://127.0.0.1:8000/GetBookedSlots/", {
        charger_id: id,
        charging_date: selectedDate,
      })
      .then((res) => {
        setBookedSlots(res.data.slots);
      })
      .catch((error) => {
        console.log(error);
      });
  };

  useEffect(() => {
    if (date) {
      setStart("");
      setEnd("");
      loadBookedSlots(date);
    }
  }, [date]);

  return (
    <div className={styles.page}>
      <UserNavbar />

      <div className={styles.card}>
        <h2 className={styles.title}>Book Charging Slot</h2>

        <div className={styles.field}>
          <label>Select Date</label>

          <input
            type="date"
            value={date}
            min={minDate}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {date && (
          <div className={styles.slotGrid}>
            {generateSlots().map((slot, index) => {
              const booked = isBooked(slot);
              const past = isPastSlot(slot);
              const [s, e] = slot.split("-");

              return (
                <div
                  key={index}
                  className={
                    booked || past
                      ? styles.bookedGridSlot
                      : start === s && end === e
                      ? `${styles.availableSlot} ${styles.selectedSlot}`
                      : styles.availableSlot
                  }
                  onClick={() => {
                    if (!booked && !past) {
                      setStart(s);
                      setEnd(e);
                    }
                  }}
                >
                  {format12Hour(s)} - {format12Hour(e)}{" "}
                  {booked ? "🔴" : past ? "⛔" : "🟢"}
                </div>
              );
            })}
          </div>
        )}

        <button onClick={handleBooking} className={styles.bookBtn}>
          Confirm Booking
        </button>

        {start && (
          <p style={{ marginTop: "15px", fontWeight: "bold", color: "#fff" }}>
            Selected Slot: {format12Hour(start)} - {format12Hour(end)}
          </p>
        )}
      </div>
    </div>
  );
};

export default BookSlot;