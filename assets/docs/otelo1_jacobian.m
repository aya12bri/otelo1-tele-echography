function [J, T] = otelo1_jacobian(q, al)
% OTELO1_JACOBIAN  Jacobian of OTELO 1, built from the DH table of Section 5.
%   q  = [q1 q2 q3 q4 q5 q6]  (q1, q2, q6 in mm ; q3, q4, q5 in rad)
%   al = design angle alpha (rad), 42.7 deg in this report
%   J  = 6x6 Jacobian, xdot = J*qdot, with xdot = [v ; w]
%        v = linear velocity of the probe tip (mm/s), w = angular velocity (rad/s)
%   T  = 4x4x6 array: pose of frames R1..R6 in the world frame

% Modified DH table (Khalil-Kleinfinger), same as Table 2 and otelo_dh.m
%      alpha_j   d_j  theta_j  r_j
DH = [ 0,        0,   0,       q(1) ;   % P1
      -pi/2,     0,  -pi/2,    q(2) ;   % P2
      -pi/2,     0,   q(3),    0    ;   % R1
       al,       0,   q(4),    0    ;   % R2
       al,       0,   q(5),    0    ;   % R3
       0,        0,   0,       q(6) ];  % P3
sigma = [1 1 0 0 0 1];                  % 1 = prismatic, 0 = revolute

Z = [0 0 1 0; 0 1 0 0; -1 0 0 0; 0 0 0 1];   % world frame -> frame 0
M = Z;
T = zeros(4, 4, 6);
for j = 1:6
    a = DH(j,1); d = DH(j,2); th = DH(j,3); r = DH(j,4);
    Tj = [cos(th)         -sin(th)         0        d;
          cos(a)*sin(th)   cos(a)*cos(th)  -sin(a)  -r*sin(a);
          sin(a)*sin(th)   sin(a)*cos(th)   cos(a)   r*cos(a);
          0                0                0        1];
    M = M * Tj;
    T(:,:,j) = M;                       % pose of frame Rj in the world frame
end

p = T(1:3, 4, 6);                       % probe tip
J = zeros(6, 6);
for j = 1:6
    z = T(1:3, 3, j);                   % axis of joint j
    o = T(1:3, 4, j);                   % origin of frame j
    if sigma(j) == 1                    % prismatic joint
        J(:, j) = [z ; 0; 0; 0];
    else                                % revolute joint
        J(:, j) = [cross(z, p - o) ; z];
    end
end
end
