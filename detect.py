import cv2
import time

body_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_fullbody.xml')

if body_cascade.empty():
    body_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_upperbody.xml')


cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Error: Could not open camera.")
    exit()

start_time = time.time()
violation_count = 0
alert_history = []

print("Starting person detection... Press 'q' to quit.")

while True:
    ret, frame = cv2.VideoFrame(frame)

    if not ret:
        print("Error: Could not read frame.")
        break

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    bodies = body_cascade.detectMultiScale(gray, 1.1, 3)

    person_count = len(bodies)
    for (x, y, w, h) in bodies:
        color = (0, 255, 0) if person_count == 1 else (0, 0, 255)
        cv2.rectangle(frame, (x, y), (x+w, y+h), color, 2)
        cv2.putText(frame, f'Person', (x, y-10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, color, 2)

    cv2.putText(frame, f'People Count: {person_count}', (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)

    if person_count > 1:
        if 'multiple_people' not in alert_history:
            violation_count += 1
            alert_history.append('multiple_people')
            print(f"VIOLATION: {person_count} people detected!")
    elif person_count == 1:
        if 'multiple_people' in alert_history:
            alert_history.remove('multiple_people')
            print("Cleared: Only one person detected.")
    else:
        if 'no_person' not in alert_history:
            alert_history.append('no_person')
            print("WARNING: No person detected!")

    elapsed_time = time.time() - start_time
    minutes = int(elapsed_time // 60)
    seconds = int(elapsed_time % 60)
    time_str = f'{minutes}:{seconds:02d}'
    cv2.putText(frame, f'Time: {time_str}', (10, 70), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)

    cv2.putText(frame, f'Violations: {violation_count}', (10, 110), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)

    cv2.imshow('Person Detection', frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()

print("Detection stopped.")
print(f"Total violations: {violation_count}")
