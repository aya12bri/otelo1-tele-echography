%% OTELO 1 : Jacobian, singularities and workspace
% Report section "Kinematics, Jacobian and singularities".
% Uses otelo1_jacobian.m (same folder) and the DH table of the previous section.
clear; clc; close all;
al = 42.7*pi/180;                       % design angle alpha (rad)

%% 1) Jacobian at the configuration of Section 5
q = [10, -15, 30*pi/180, 120*pi/180, -40*pi/180, 5];
J = otelo1_jacobian(q, al);
disp('J ='); disp(round(J*1e4)/1e4)
d_num = det(J);
d_formula = sin(al)^2*sin(q(4))*(cos(al)^2 - sin(al)^2*cos(q(4)));
fprintf('det J : %.4f (numerical), %.4f (formula)\n', d_num, d_formula);

%% 2) Check against finite differences of the forward model
h = 1e-6; [~, T0] = otelo1_jacobian(q, al);
p0 = T0(1:3,4,6); R0 = T0(1:3,1:3,6); Jfd = zeros(6);
for j = 1:6
    dq = zeros(1,6); dq(j) = h;
    [~, T1] = otelo1_jacobian(q + dq, al);
    W = (T1(1:3,1:3,6) - R0)/h * R0';    % skew matrix of the angular velocity
    Jfd(:,j) = [(T1(1:3,4,6) - p0)/h ; W(3,2) ; W(1,3) ; W(2,1)];
end
fprintf('max |J - J_finite_diff| = %.1e\n', max(abs(J(:) - Jfd(:))));

%% 3) Singularities : sweep q4 (det J does not depend on q1, q2, q3, q5, q6)
q4 = linspace(-pi, pi, 721);
d = zeros(size(q4));
for k = 1:numel(q4)
    d(k) = det(otelo1_jacobian([0 0 0 q4(k) 0 5], al));
end
idx = find(abs(d) < 1e-9);
fprintf('det J = 0 for q4 = '); fprintf('%.0f deg  ', q4(idx)*180/pi); fprintf('\n');
tilt = acos(cos(al)^2 - sin(al)^2*cos(q4))*180/pi;
figure; plot(q4*180/pi, d, 'LineWidth', 1.5); hold on; grid on;
plot(q4(idx)*180/pi, d(idx), 'ro', 'MarkerSize', 8);
xlabel('q_4 (deg)'); ylabel('det J'); title('det J as a function of q_4');

%% 4) Dexterity of the wrist : inverse condition number of the orientation block
alphas = [22.5 30 42.7]*pi/180;
figure; hold on; grid on;
for i = 1:3
    ik = zeros(size(q4)); th = zeros(size(q4));
    for k = 1:numel(q4)
        Jk = otelo1_jacobian([0 0 0 q4(k) 0 0], alphas(i));
        s = svd(Jk(4:6, 3:5));          % orientation block (revolute joints)
        ik(k) = s(end)/s(1);
        th(k) = acos(cos(alphas(i))^2 - sin(alphas(i))^2*cos(q4(k)))*180/pi;
    end
    plot(th(q4 >= 0), ik(q4 >= 0), 'LineWidth', 1.5);
    good = th(ik >= 0.1);
    fprintf('alpha = %.1f deg : 1/cond >= 0.1 for tilt in [%.1f, %.1f] deg\n', ...
            alphas(i)*180/pi, min(good), max(good));
end
xlabel('probe tilt \theta (deg)'); ylabel('1/cond(J_\omega)');
legend('\alpha = 22.5 deg (TERESA)', '\alpha = 30 deg', '\alpha = 42.7 deg (this report)');

%% 5) Joint rates near the central singularity
w_des = [0; 0; 0; 0.1; 0; 0];          % doctor's gesture : 0.1 rad/s about x_w
q4s = (179:-1:90)*pi/180;
rate = zeros(size(q4s));
for k = 1:numel(q4s)
    Jk = otelo1_jacobian([0 0 0 q4s(k) 0 0], al);
    qdot = Jk \ w_des;                   % inverse kinematics : qdot = J^-1 * xdot
    rate(k) = norm(qdot(3:5));           % speed of the three wrist motors
end
fprintf('wrist joint rate : %.2f rad/s at q4 = 179 deg, %.2f rad/s at q4 = 90 deg\n', ...
        rate(1), rate(end));
figure; plot(180 - q4s*180/pi, rate, 'LineWidth', 1.5); grid on;
xlabel('distance to the singularity, 180 - q_4 (deg)'); ylabel('wrist joint rate (rad/s)');
title('Same probe gesture (0.1 rad/s), required motor speed');
